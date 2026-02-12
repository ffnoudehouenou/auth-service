// ============================================
// LINKEDIN STRATEGY - LinkedIn OAuth 2.0
// ============================================

import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-linkedin-oauth2';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class LinkedInStrategy extends PassportStrategy(Strategy, 'linkedin') {
  constructor(private readonly configService: ConfigService) {
    super({
      clientID: configService.get<string>('linkedin.clientId'),
      clientSecret: configService.get<string>('linkedin.clientSecret'),
      callbackURL: configService.get<string>('linkedin.callbackUrl'),
      scope: ['r_emailaddress', 'r_liteprofile'],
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
      email: emails?.[0]?.value || '',
      name: displayName || 'LinkedIn User',
      avatar: photos?.[0]?.value,
      accessToken,
    };

    done(null, user);
  }
}
