// ============================================
// AUTH SERVICE - UNIT TESTS
// ============================================

import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../../src/modules/auth/auth.service';
import { UsersService } from '../../src/modules/users/users.service';
import { EventsService } from '../../src/modules/events/events.service';
import { RedisService } from '../../src/modules/redis/redis.service';
import { AuthProvider, UserRole, UserStatus } from '../../src/modules/users/schemas/user.schema';

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: jest.Mocked<UsersService>;
  let jwtService: jest.Mocked<JwtService>;
  let eventsService: jest.Mocked<EventsService>;
  let redisService: jest.Mocked<RedisService>;

  const mockUser = {
    id: 'user-123',
    _id: 'user-123',
    email: 'test@example.com',
    name: 'Test User',
    password: 'hashedPassword',
    provider: AuthProvider.LOCAL,
    role: UserRole.USER,
    status: UserStatus.ACTIVE,
    emailVerified: true,
    refreshTokens: [],
    failedLoginAttempts: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: {
            findByEmail: jest.fn(),
            findByEmailWithPassword: jest.fn(),
            findById: jest.fn(),
            create: jest.fn(),
            createFromOAuth: jest.fn(),
            addRefreshToken: jest.fn(),
            removeRefreshToken: jest.fn(),
            removeAllRefreshTokens: jest.fn(),
            validateRefreshToken: jest.fn(),
            validatePassword: jest.fn(),
            isAccountLocked: jest.fn(),
            recordFailedLogin: jest.fn(),
            resetFailedLogins: jest.fn(),
            verifyEmail: jest.fn(),
            createPasswordResetToken: jest.fn(),
            resetPassword: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            signAsync: jest.fn(),
            decode: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultValue?: any) => {
              const config: Record<string, any> = {
                'jwt.accessExpiresIn': '15m',
                'jwt.refreshExpiresIn': '7d',
              };
              return config[key] || defaultValue;
            }),
          },
        },
        {
          provide: EventsService,
          useValue: {
            emitUserRegistered: jest.fn(),
            emitUserLoggedIn: jest.fn(),
            emitUserLoggedOut: jest.fn(),
            emitTokenRefreshed: jest.fn(),
            emitEmailVerified: jest.fn(),
            emitPasswordReset: jest.fn(),
          },
        },
        {
          provide: RedisService,
          useValue: {
            blacklistToken: jest.fn(),
            isTokenBlacklisted: jest.fn(),
          },
        },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
    usersService = module.get(UsersService);
    jwtService = module.get(JwtService);
    eventsService = module.get(EventsService);
    redisService = module.get(RedisService);
  });

  describe('register', () => {
    const registerDto = {
      email: 'newuser@example.com',
      password: 'Password123',
      name: 'New User',
    };

    it('should successfully register a new user', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.create.mockResolvedValue(mockUser as any);
      jwtService.signAsync.mockResolvedValueOnce('access-token').mockResolvedValueOnce('refresh-token');

      const result = await authService.register(registerDto);

      expect(usersService.create).toHaveBeenCalledWith({
        email: registerDto.email,
        password: registerDto.password,
        name: registerDto.name,
        provider: AuthProvider.LOCAL,
      });
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(eventsService.emitUserRegistered).toHaveBeenCalled();
    });

    it('should throw ConflictException if user already exists', async () => {
      usersService.findByEmail.mockResolvedValue(mockUser as any);

      await expect(authService.register(registerDto)).rejects.toThrow('User with this email already exists');
    });
  });

  describe('login', () => {
    const loginDto = {
      email: 'test@example.com',
      password: 'Password123',
    };

    it('should successfully login with valid credentials', async () => {
      usersService.isAccountLocked.mockResolvedValue(false);
      usersService.findByEmailWithPassword.mockResolvedValue(mockUser as any);
      usersService.validatePassword.mockResolvedValue(true);
      jwtService.signAsync.mockResolvedValueOnce('access-token').mockResolvedValueOnce('refresh-token');

      const result = await authService.login(loginDto);

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(usersService.resetFailedLogins).toHaveBeenCalledWith(mockUser.id);
      expect(eventsService.emitUserLoggedIn).toHaveBeenCalled();
    });

    it('should throw UnauthorizedException if account is locked', async () => {
      usersService.isAccountLocked.mockResolvedValue(true);

      await expect(authService.login(loginDto)).rejects.toThrow(
        'Account is temporarily locked due to multiple failed login attempts',
      );
    });

    it('should throw UnauthorizedException if user not found', async () => {
      usersService.isAccountLocked.mockResolvedValue(false);
      usersService.findByEmailWithPassword.mockResolvedValue(null);

      await expect(authService.login(loginDto)).rejects.toThrow('Invalid credentials');
      expect(usersService.recordFailedLogin).toHaveBeenCalledWith(loginDto.email);
    });

    it('should throw UnauthorizedException if password is invalid', async () => {
      usersService.isAccountLocked.mockResolvedValue(false);
      usersService.findByEmailWithPassword.mockResolvedValue(mockUser as any);
      usersService.validatePassword.mockResolvedValue(false);

      await expect(authService.login(loginDto)).rejects.toThrow('Invalid credentials');
      expect(usersService.recordFailedLogin).toHaveBeenCalledWith(loginDto.email);
    });
  });

  describe('refreshTokens', () => {
    it('should successfully refresh tokens', async () => {
      redisService.isTokenBlacklisted.mockResolvedValue(false);
      usersService.validateRefreshToken.mockResolvedValue(true);
      usersService.findById.mockResolvedValue(mockUser as any);
      jwtService.signAsync.mockResolvedValueOnce('new-access-token').mockResolvedValueOnce('new-refresh-token');

      const result = await authService.refreshTokens('user-123', 'old-refresh-token');

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(usersService.removeRefreshToken).toHaveBeenCalledWith('user-123', 'old-refresh-token');
      expect(usersService.addRefreshToken).toHaveBeenCalled();
    });

    it('should throw UnauthorizedException if token is blacklisted', async () => {
      redisService.isTokenBlacklisted.mockResolvedValue(true);

      await expect(authService.refreshTokens('user-123', 'blacklisted-token')).rejects.toThrow(
        'Token has been revoked',
      );
    });

    it('should throw UnauthorizedException if refresh token is invalid', async () => {
      redisService.isTokenBlacklisted.mockResolvedValue(false);
      usersService.validateRefreshToken.mockResolvedValue(false);

      await expect(authService.refreshTokens('user-123', 'invalid-token')).rejects.toThrow(
        'Invalid refresh token',
      );
    });
  });

  describe('logout', () => {
    it('should successfully logout', async () => {
      jwtService.decode.mockReturnValue({ exp: Math.floor(Date.now() / 1000) + 3600 });

      await authService.logout('user-123', 'refresh-token');

      expect(usersService.removeRefreshToken).toHaveBeenCalledWith('user-123', 'refresh-token');
      expect(redisService.blacklistToken).toHaveBeenCalled();
      expect(eventsService.emitUserLoggedOut).toHaveBeenCalled();
    });
  });

  describe('oauthLogin', () => {
    const oauthProfile = {
      id: 'google-123',
      email: 'oauth@example.com',
      name: 'OAuth User',
      avatar: 'https://example.com/avatar.jpg',
    };

    it('should successfully login with OAuth', async () => {
      usersService.createFromOAuth.mockResolvedValue(mockUser as any);
      jwtService.signAsync.mockResolvedValueOnce('access-token').mockResolvedValueOnce('refresh-token');

      const result = await authService.oauthLogin(AuthProvider.GOOGLE, oauthProfile);

      expect(usersService.createFromOAuth).toHaveBeenCalledWith(
        oauthProfile.email,
        oauthProfile.name,
        AuthProvider.GOOGLE,
        oauthProfile.id,
        oauthProfile.avatar,
      );
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(eventsService.emitUserLoggedIn).toHaveBeenCalled();
    });
  });
});
