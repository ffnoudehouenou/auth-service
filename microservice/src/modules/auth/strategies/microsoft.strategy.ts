// ============================================
// MICROSOFT STRATEGY - Microsoft OAuth 2.0
// ============================================

import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-microsoft';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MicrosoftStrategy extends PassportStrategy(Strategy, 'microsoft') {
  constructor(private readonly configService: ConfigService) {
    super({
      clientID: configService.get<string>('microsoft.clientId'),
      clientSecret: configService.get<string>('microsoft.clientSecret'),
      callbackURL: configService.get<string>('microsoft.callbackUrl'),
      scope: ['user.read'],
      tenant: 'common',
    });
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    profile: any,
    done: (error: any, user?: any) => void,
  ): Promise<any> {
    const { id, displayName, emails, photos } = profile;
    
    const user = {
      providerId: id,
      email: emails?.[0]?.value || profile._json?.mail || profile._json?.userPrincipalName || '',
      name: displayName || 'Microsoft User',
      avatar: photos?.[0]?.value,
      accessToken,
    };

    done(null, user);
  }
}
