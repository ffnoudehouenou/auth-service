// ============================================
// USERS SERVICE - Credential management
// Note: This only manages authentication credentials
// User profiles are managed by the USER microservice
// ============================================

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import {
  User,
  UserDocument,
  AuthProvider,
  UserStatus,
} from './schemas/user.schema';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);
  
  // Account lockout settings
  private readonly MAX_FAILED_ATTEMPTS = 5;
  private readonly LOCK_TIME_MINUTES = 30;

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  /**
   * Create a new user (local registration)
   */
  async create(createUserDto: CreateUserDto): Promise<UserDocument> {
    const user = new this.userModel({
      ...createUserDto,
      status: UserStatus.PENDING_VERIFICATION,
      emailVerificationToken: uuidv4(),
    });
    
    return user.save();
  }

  /**
   * Create or update user from OAuth provider
   */
  async createFromOAuth(
    email: string,
    name: string,
    provider: AuthProvider,
    providerId: string,
    avatar?: string,
  ): Promise<UserDocument> {
    let user = await this.userModel.findOne({ email });

    if (user) {
      // Update existing user's OAuth info
      user.provider = provider;
      user.providerId = providerId;
      user.emailVerified = true;
      user.status = UserStatus.ACTIVE;
      if (avatar) user.avatar = avatar;
      await user.save();
    } else {
      // Create new user from OAuth
      user = await this.userModel.create({
        email,
        name,
        provider,
        providerId,
        avatar,
        emailVerified: true,
        status: UserStatus.ACTIVE,
      });
    }

    return user;
  }

  /**
   * Find user by ID
   */
  async findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).exec();
  }

  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email: email.toLowerCase() }).exec();
  }

  /**
   * Find user by email with password (for authentication)
   */
  async findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({ email: email.toLowerCase() })
      .select('+password +refreshTokens')
      .exec();
  }

  /**
   * Validate password
   */
  async validatePassword(user: UserDocument, password: string): Promise<boolean> {
    if (!user.password) return false;
    return bcrypt.compare(password, user.password);
  }

  /**
   * Add refresh token to user
   */
  async addRefreshToken(userId: string, token: string): Promise<void> {
    // Hash the token before storing
    const hashedToken = await bcrypt.hash(token, 10);
    
    await this.userModel.findByIdAndUpdate(
      userId,
      { 
        $push: { refreshTokens: hashedToken },
        lastLoginAt: new Date(),
      },
    );
  }

  /**
   * Validate refresh token
   */
  async validateRefreshToken(userId: string, token: string): Promise<boolean> {
    const user = await this.userModel
      .findById(userId)
      .select('+refreshTokens')
      .exec();

    if (!user || !user.refreshTokens.length) return false;

    // Check if any stored token matches
    for (const storedToken of user.refreshTokens) {
      const isValid = await bcrypt.compare(token, storedToken);
      if (isValid) return true;
    }

    return false;
  }

  /**
   * Remove refresh token
   */
  async removeRefreshToken(userId: string, token: string): Promise<void> {
    const user = await this.userModel
      .findById(userId)
      .select('+refreshTokens')
      .exec();

    if (!user) return;

    // Find and remove the matching token
    const updatedTokens: string[] = [];
    for (const storedToken of user.refreshTokens) {
      const isMatch = await bcrypt.compare(token, storedToken);
      if (!isMatch) {
        updatedTokens.push(storedToken);
      }
    }

    await this.userModel.findByIdAndUpdate(userId, {
      refreshTokens: updatedTokens,
    });
  }

  /**
   * Remove all refresh tokens (logout all devices)
   */
  async removeAllRefreshTokens(userId: string): Promise<void> {
    await this.userModel.findByIdAndUpdate(userId, {
      refreshTokens: [],
    });
  }

  /**
   * Check if account is locked
   */
  async isAccountLocked(email: string): Promise<boolean> {
    const user = await this.userModel.findOne({ email: email.toLowerCase() });
    
    if (!user || !user.lockUntil) return false;
    
    if (user.lockUntil > new Date()) {
      return true;
    }

    // Lock expired, reset
    await this.userModel.findByIdAndUpdate(user._id, {
      $unset: { lockUntil: 1 },
      failedLoginAttempts: 0,
    });

    return false;
  }

  /**
   * Record failed login attempt
   */
  async recordFailedLogin(email: string): Promise<void> {
    const user = await this.userModel.findOne({ email: email.toLowerCase() });
    if (!user) return;

    const updates: any = {
      $inc: { failedLoginAttempts: 1 },
      lastFailedLogin: new Date(),
    };

    // Lock account if max attempts exceeded
    if (user.failedLoginAttempts + 1 >= this.MAX_FAILED_ATTEMPTS) {
      updates.lockUntil = new Date(Date.now() + this.LOCK_TIME_MINUTES * 60 * 1000);
      this.logger.warn(`Account locked for ${email} due to multiple failed attempts`);
    }

    await this.userModel.findByIdAndUpdate(user._id, updates);
  }

  /**
   * Reset failed login attempts
   */
  async resetFailedLogins(userId: string): Promise<void> {
    await this.userModel.findByIdAndUpdate(userId, {
      failedLoginAttempts: 0,
      $unset: { lockUntil: 1, lastFailedLogin: 1 },
    });
  }

  /**
   * Verify email
   */
  async verifyEmail(token: string): Promise<UserDocument> {
    const user = await this.userModel
      .findOne({ emailVerificationToken: token })
      .select('+emailVerificationToken');

    if (!user) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    user.emailVerified = true;
    user.emailVerificationToken = undefined;
    user.status = UserStatus.ACTIVE;
    await user.save();

    return user;
  }

  /**
   * Create password reset token
   */
  async createPasswordResetToken(email: string): Promise<string | null> {
    const user = await this.userModel.findOne({ email: email.toLowerCase() });
    
    if (!user) return null;

    const resetToken = uuidv4();
    const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await this.userModel.findByIdAndUpdate(user._id, {
      passwordResetToken: resetToken,
      passwordResetExpires: resetExpires,
    });

    return resetToken;
  }

  /**
   * Reset password
   */
  async resetPassword(token: string, newPassword: string): Promise<UserDocument> {
    const user = await this.userModel
      .findOne({
        passwordResetToken: token,
        passwordResetExpires: { $gt: new Date() },
      })
      .select('+passwordResetToken +passwordResetExpires');

    if (!user) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    user.password = newPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.refreshTokens = []; // Invalidate all sessions
    await user.save();

    return user;
  }

  /**
   * Update last login info
   */
  async updateLastLogin(userId: string, ip?: string): Promise<void> {
    await this.userModel.findByIdAndUpdate(userId, {
      lastLoginAt: new Date(),
      lastLoginIp: ip,
    });
  }
}
