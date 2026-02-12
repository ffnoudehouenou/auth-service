// ============================================
// EVENTS SERVICE - Event publishing
// ============================================

import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { AuthProvider } from '../users/schemas/user.schema';

export interface UserRegisteredEvent {
  userId: string;
  email: string;
  name: string;
  provider: AuthProvider;
  timestamp?: Date;
}

export interface UserLoggedInEvent {
  userId: string;
  email: string;
  provider: AuthProvider;
  ip?: string;
  userAgent?: string;
  timestamp?: Date;
}

export interface UserLoggedOutEvent {
  userId: string;
  allDevices?: boolean;
  timestamp?: Date;
}

export interface TokenRefreshedEvent {
  userId: string;
  timestamp?: Date;
}

export interface EmailVerifiedEvent {
  userId: string;
  email: string;
  timestamp?: Date;
}

export interface PasswordResetEvent {
  userId: string;
  timestamp?: Date;
}

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);

  constructor(
    @Inject('AUTH_EVENTS_SERVICE') private readonly client: ClientProxy,
  ) {}

  /**
   * Emit user registered event
   */
  async emitUserRegistered(payload: UserRegisteredEvent): Promise<void> {
    const event = { ...payload, timestamp: new Date() };
    this.logger.log(`Emitting user.registered event for user ${payload.userId}`);
    this.client.emit('user.registered', event);
  }

  /**
   * Emit user logged in event
   */
  async emitUserLoggedIn(payload: UserLoggedInEvent): Promise<void> {
    const event = { ...payload, timestamp: new Date() };
    this.logger.log(`Emitting user.logged_in event for user ${payload.userId}`);
    this.client.emit('user.logged_in', event);
  }

  /**
   * Emit user logged out event
   */
  async emitUserLoggedOut(payload: UserLoggedOutEvent): Promise<void> {
    const event = { ...payload, timestamp: new Date() };
    this.logger.log(`Emitting user.logged_out event for user ${payload.userId}`);
    this.client.emit('user.logged_out', event);
  }

  /**
   * Emit token refreshed event
   */
  async emitTokenRefreshed(payload: TokenRefreshedEvent): Promise<void> {
    const event = { ...payload, timestamp: new Date() };
    this.logger.log(`Emitting token.refreshed event for user ${payload.userId}`);
    this.client.emit('token.refreshed', event);
  }

  /**
   * Emit email verified event
   */
  async emitEmailVerified(payload: EmailVerifiedEvent): Promise<void> {
    const event = { ...payload, timestamp: new Date() };
    this.logger.log(`Emitting email.verified event for user ${payload.userId}`);
    this.client.emit('email.verified', event);
  }

  /**
   * Emit password reset event
   */
  async emitPasswordReset(payload: PasswordResetEvent): Promise<void> {
    const event = { ...payload, timestamp: new Date() };
    this.logger.log(`Emitting password.reset event for user ${payload.userId}`);
    this.client.emit('password.reset', event);
  }

  /**
   * Send RPC request to validate token (for other services)
   */
  async validateToken(token: string): Promise<any> {
    return this.client.send('auth.validate_token', { token }).toPromise();
  }

  /**
   * Send RPC request to get user by ID (for other services)
   */
  async getUserById(userId: string): Promise<any> {
    return this.client.send('auth.get_user', { userId }).toPromise();
  }
}
