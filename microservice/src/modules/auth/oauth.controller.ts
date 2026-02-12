// ============================================
// OAUTH CONTROLLER - OAuth authentication endpoints
// ============================================

import {
  Controller,
  Get,
  UseGuards,
  Req,
  Res,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiExcludeEndpoint,
} from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { GoogleAuthGuard } from './guards/google-auth.guard';
import { GitHubAuthGuard } from './guards/github-auth.guard';
import { FacebookAuthGuard } from './guards/facebook-auth.guard';
import { MicrosoftAuthGuard } from './guards/microsoft-auth.guard';
import { LinkedInAuthGuard } from './guards/linkedin-auth.guard';
import { Public } from './decorators/public.decorator';
import { AuthProvider } from '../users/schemas/user.schema';

@ApiTags('OAuth')
@Controller({ path: 'auth/oauth', version: '1' })
@Public()
export class OAuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  // ==========================================
  // GOOGLE
  // ==========================================

  @Get('google')
  @UseGuards(GoogleAuthGuard)
  @ApiOperation({ summary: 'Initiate Google OAuth flow' })
  @ApiResponse({ status: 302, description: 'Redirects to Google login' })
  async googleAuth() {
    // Guard handles redirect
  }

  @Get('google/callback')
  @UseGuards(GoogleAuthGuard)
  @ApiExcludeEndpoint()
  async googleCallback(@Req() req: Request, @Res() res: Response) {
    return this.handleOAuthCallback(req, res, AuthProvider.GOOGLE);
  }

  // ==========================================
  // GITHUB
  // ==========================================

  @Get('github')
  @UseGuards(GitHubAuthGuard)
  @ApiOperation({ summary: 'Initiate GitHub OAuth flow' })
  @ApiResponse({ status: 302, description: 'Redirects to GitHub login' })
  async githubAuth() {
    // Guard handles redirect
  }

  @Get('github/callback')
  @UseGuards(GitHubAuthGuard)
  @ApiExcludeEndpoint()
  async githubCallback(@Req() req: Request, @Res() res: Response) {
    return this.handleOAuthCallback(req, res, AuthProvider.GITHUB);
  }

  // ==========================================
  // FACEBOOK
  // ==========================================

  @Get('facebook')
  @UseGuards(FacebookAuthGuard)
  @ApiOperation({ summary: 'Initiate Facebook OAuth flow' })
  @ApiResponse({ status: 302, description: 'Redirects to Facebook login' })
  async facebookAuth() {
    // Guard handles redirect
  }

  @Get('facebook/callback')
  @UseGuards(FacebookAuthGuard)
  @ApiExcludeEndpoint()
  async facebookCallback(@Req() req: Request, @Res() res: Response) {
    return this.handleOAuthCallback(req, res, AuthProvider.FACEBOOK);
  }

  // ==========================================
  // MICROSOFT
  // ==========================================

  @Get('microsoft')
  @UseGuards(MicrosoftAuthGuard)
  @ApiOperation({ summary: 'Initiate Microsoft OAuth flow' })
  @ApiResponse({ status: 302, description: 'Redirects to Microsoft login' })
  async microsoftAuth() {
    // Guard handles redirect
  }

  @Get('microsoft/callback')
  @UseGuards(MicrosoftAuthGuard)
  @ApiExcludeEndpoint()
  async microsoftCallback(@Req() req: Request, @Res() res: Response) {
    return this.handleOAuthCallback(req, res, AuthProvider.MICROSOFT);
  }

  // ==========================================
  // LINKEDIN
  // ==========================================

  @Get('linkedin')
  @UseGuards(LinkedInAuthGuard)
  @ApiOperation({ summary: 'Initiate LinkedIn OAuth flow' })
  @ApiResponse({ status: 302, description: 'Redirects to LinkedIn login' })
  async linkedinAuth() {
    // Guard handles redirect
  }

  @Get('linkedin/callback')
  @UseGuards(LinkedInAuthGuard)
  @ApiExcludeEndpoint()
  async linkedinCallback(@Req() req: Request, @Res() res: Response) {
    return this.handleOAuthCallback(req, res, AuthProvider.LINKEDIN);
  }

  // ==========================================
  // HELPER METHODS
  // ==========================================

  private async handleOAuthCallback(
    req: Request,
    res: Response,
    provider: AuthProvider,
  ) {
    try {
      const user = req.user as any;
      
      if (!user) {
        const failureUrl = this.configService.get('frontend.loginFailureUrl');
        return res.redirect(`${failureUrl}&provider=${provider}`);
      }

      const ip = req.ip || req.socket.remoteAddress;
      const userAgent = req.headers['user-agent'];

      const tokens = await this.authService.oauthLogin(
        provider,
        {
          id: user.providerId,
          email: user.email,
          name: user.name,
          avatar: user.avatar,
        },
        ip,
        userAgent,
      );

      // Redirect to frontend with tokens
      const successUrl = this.configService.get('frontend.loginSuccessUrl');
      const redirectUrl = new URL(successUrl);
      redirectUrl.searchParams.set('accessToken', tokens.accessToken);
      redirectUrl.searchParams.set('refreshToken', tokens.refreshToken);
      redirectUrl.searchParams.set('provider', provider);

      return res.redirect(redirectUrl.toString());
    } catch (error) {
      const failureUrl = this.configService.get('frontend.loginFailureUrl');
      return res.redirect(`${failureUrl}&error=${encodeURIComponent((error as Error).message)}`);
    }
  }
}
