// ============================================
// AUTH SERVICE - Authentication logic
// ============================================

import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { EventsService } from '../events/events.service';
import { RedisService } from '../redis/redis.service';
import { UserDocument, AuthProvider } from '../users/schemas/user.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { TokensResponseDto } from './dto/tokens-response.dto';
import { v4 as uuidv4 } from 'uuid';

export interface JwtPayload {
  sub: string;
  email: string;
  name: string;
  role: string;
  type: 'access' | 'refresh';
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly eventsService: EventsService,
    private readonly redisService: RedisService,
  ) {}

  /**
   * Register a new user
   */
  async register(registerDto: RegisterDto, ip?: string): Promise<TokensResponseDto> {
    const { email, password, name } = registerDto;

    // Check if user exists
    const existingUser = await this.usersService.findByEmail(email);
    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    // Create user
    const user = await this.usersService.create({
      email,
      password,
      name,
      provider: AuthProvider.LOCAL,
    });

    // Generate tokens
    const tokens = await this.generateTokens(user);

    // Store refresh token
    await this.usersService.addRefreshToken(user.id, tokens.refreshToken);

    // Emit event
    await this.eventsService.emitUserRegistered({
      userId: user.id,
      email: user.email,
      name: user.name,
      provider: AuthProvider.LOCAL,
    });

    return tokens;
  }

  /**
   * Login with email and password
   */
  async login(
    loginDto: LoginDto,
    ip?: string,
    userAgent?: string,
  ): Promise<TokensResponseDto> {
    const { email, password } = loginDto;

    // Check if account is locked
    const isLocked = await this.usersService.isAccountLocked(email);
    if (isLocked) {
      throw new UnauthorizedException(
        'Account is temporarily locked due to multiple failed login attempts',
      );
    }

    // Find user with password
    const user = await this.usersService.findByEmailWithPassword(email);
    if (!user) {
      await this.usersService.recordFailedLogin(email);
      throw new UnauthorizedException('Invalid credentials');
    }

    // Validate password
    const isPasswordValid = await this.usersService.validatePassword(user, password);
    if (!isPasswordValid) {
      await this.usersService.recordFailedLogin(email);
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if email is verified (for local auth)
    if (user.provider === AuthProvider.LOCAL && !user.emailVerified) {
      throw new UnauthorizedException('Please verify your email before logging in');
    }

    // Reset failed login attempts
    await this.usersService.resetFailedLogins(user.id);

    // Generate tokens
    const tokens = await this.generateTokens(user);

    // Store refresh token
    await this.usersService.addRefreshToken(user.id, tokens.refreshToken);

    // Emit event
    await this.eventsService.emitUserLoggedIn({
      userId: user.id,
      email: user.email,
      provider: user.provider,
      ip,
      userAgent,
    });

    return tokens;
  }

  /**
   * Validate user for local strategy
   */
  async validateUser(email: string, password: string): Promise<UserDocument | null> {
    const user = await this.usersService.findByEmailWithPassword(email);
    if (!user) return null;

    const isPasswordValid = await this.usersService.validatePassword(user, password);
    if (!isPasswordValid) return null;

    return user;
  }

  /**
   * OAuth login/register
   */
  async oauthLogin(
    provider: AuthProvider,
    profile: {
      id: string;
      email: string;
      name: string;
      avatar?: string;
    },
    ip?: string,
    userAgent?: string,
  ): Promise<TokensResponseDto> {
    // Create or update user
    const user = await this.usersService.createFromOAuth(
      profile.email,
      profile.name,
      provider,
      profile.id,
      profile.avatar,
    );

    // Generate tokens
    const tokens = await this.generateTokens(user);

    // Store refresh token
    await this.usersService.addRefreshToken(user.id, tokens.refreshToken);

    // Emit event
    await this.eventsService.emitUserLoggedIn({
      userId: user.id,
      email: user.email,
      provider,
      ip,
      userAgent,
    });

    return tokens;
  }

  /**
   * Refresh access token
   */
  async refreshTokens(
    userId: string,
    refreshToken: string,
  ): Promise<TokensResponseDto> {
    // Check if token is blacklisted
    const isBlacklisted = await this.redisService.isTokenBlacklisted(refreshToken);
    if (isBlacklisted) {
      throw new UnauthorizedException('Token has been revoked');
    }

    // Validate refresh token exists in user's tokens
    const isValid = await this.usersService.validateRefreshToken(userId, refreshToken);
    if (!isValid) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Get user
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Remove old refresh token
    await this.usersService.removeRefreshToken(userId, refreshToken);

    // Generate new tokens
    const tokens = await this.generateTokens(user);

    // Store new refresh token
    await this.usersService.addRefreshToken(userId, tokens.refreshToken);

    // Emit event
    await this.eventsService.emitTokenRefreshed({ userId });

    return tokens;
  }

  /**
   * Logout (invalidate tokens)
   */
  async logout(userId: string, refreshToken: string): Promise<void> {
    // Remove refresh token from user
    await this.usersService.removeRefreshToken(userId, refreshToken);

    // Blacklist the refresh token in Redis
    const payload = this.jwtService.decode(refreshToken) as JwtPayload;
    if (payload?.exp) {
      const ttl = payload.exp - Math.floor(Date.now() / 1000);
      if (ttl > 0) {
        await this.redisService.blacklistToken(refreshToken, ttl);
      }
    }

    // Emit event
    await this.eventsService.emitUserLoggedOut({ userId });
  }

  /**
   * Logout from all devices
   */
  async logoutAll(userId: string): Promise<void> {
    await this.usersService.removeAllRefreshTokens(userId);

    // Emit event
    await this.eventsService.emitUserLoggedOut({ userId, allDevices: true });
  }

  /**
   * Verify email
   */
  async verifyEmail(token: string): Promise<UserDocument> {
    const user = await this.usersService.verifyEmail(token);

    // Emit event
    await this.eventsService.emitEmailVerified({
      userId: user.id,
      email: user.email,
    });

    return user;
  }

  /**
   * Request password reset
   */
  async forgotPassword(email: string): Promise<void> {
    const resetToken = await this.usersService.createPasswordResetToken(email);
    
    if (resetToken) {
      // In production, send email with reset link
      // await this.emailService.sendPasswordResetEmail(email, resetToken);
      console.log(`Password reset token for ${email}: ${resetToken}`);
    }

    // Always return success to prevent email enumeration
  }

  /**
   * Reset password
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    const user = await this.usersService.resetPassword(token, newPassword);

    // Emit event
    await this.eventsService.emitPasswordReset({ userId: user.id });
  }

  /**
   * Generate access and refresh tokens
   */
  private async generateTokens(user: UserDocument): Promise<TokensResponseDto> {
    const payload: Omit<JwtPayload, 'type'> = {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        { ...payload, type: 'access' },
        {
          expiresIn: this.configService.get('jwt.accessExpiresIn'),
        },
      ),
      this.jwtService.signAsync(
        { ...payload, type: 'refresh', jti: uuidv4() },
        {
          expiresIn: this.configService.get('jwt.refreshExpiresIn'),
        },
      ),
    ]);

    return {
      accessToken,
      refreshToken,
      expiresIn: this.getExpiresInSeconds(
        this.configService.get('jwt.accessExpiresIn', '15m'),
      ),
      tokenType: 'Bearer',
    };
  }

  /**
   * Convert time string to seconds
   */
  private getExpiresInSeconds(time: string): number {
    const match = time.match(/^(\d+)([smhd])$/);
    if (!match) return 900; // Default 15 minutes

    const value = parseInt(match[1], 10);
    const unit = match[2];

    const multipliers: Record<string, number> = {
      s: 1,
      m: 60,
      h: 3600,
      d: 86400,
    };

    return value * (multipliers[unit] || 60);
  }
}
