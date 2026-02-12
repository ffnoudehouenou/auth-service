// ============================================
// GITHUB STRATEGY - GitHub OAuth 2.0
// ============================================

import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, Profile } from 'passport-github2';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class GitHubStrategy extends PassportStrategy(Strategy, 'github') {
  constructor(private readonly configService: ConfigService) {
    super({
      clientID: configService.get<string>('github.clientId'),
      clientSecret: configService.get<string>('github.clientSecret'),
      callbackURL: configService.get<string>('github.callbackUrl'),
      scope: ['user:email'],
    });
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    profile: Profile,
    done: (error: any, user?: any) => void,
  ): Promise<any> {
    const { id, displayName, username, emails, photos } = profile;
    
    const user = {
      providerId: id,
      email: emails?.[0]?.value || `${username}@github.local`,
      name: displayName || username || 'GitHub User',
      avatar: photos?.[0]?.value,
      accessToken,
    };

    done(null, user);
  }
}
