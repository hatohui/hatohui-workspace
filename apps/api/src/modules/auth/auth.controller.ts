import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AuthGuard } from '@/modules/auth/guards/auth.guard';
import { AuthService } from '@/modules/auth/services/auth.service';
import { CurrentUser } from '@/modules/auth/decorators/current-user.decorator';
import {
  EmailSignInRequestDto,
  EmailSignInResultDto,
  EmailSignInVerifyDto,
  GoogleLoginDto,
  UserDto,
} from '@/modules/auth/dto/auth.dto';
import { SessionService } from '@/modules/auth/services/session.service';
import { EmailSignInService } from '@/modules/auth/services/email-sign-in.service';
import { clientIpOf } from '@/common/utils/client-ip';
import { SESSION_COOKIE_NAME } from '@/modules/auth/auth.constants';
import type { User } from '@prisma/client';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly session: SessionService,
    private readonly emailSignIn: EmailSignInService,
  ) {}

  @Post('google')
  @ApiOperation({
    operationId: 'loginWithGoogle',
    summary: 'Exchange a Google OAuth 2.0 authorization code for a session',
  })
  @ApiOkResponse({ type: UserDto })
  async loginWithGoogle(
    @Body() dto: GoogleLoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<UserDto> {
    const user = await this.authService.loginWithGoogle(dto.code);
    response.cookie(
      SESSION_COOKIE_NAME,
      this.session.sign(user.id),
      this.session.cookieOptions(),
    );
    return this.authService.toUserDto(user);
  }

  @Post('email-link')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'requestEmailSignInLink',
    summary:
      'Email a one-time sign-in link. Answers the same whether or not the email has an account',
  })
  async requestEmailSignInLink(
    @Body() dto: EmailSignInRequestDto,
    @Req() request: Request,
  ): Promise<void> {
    await this.emailSignIn.request({
      email: dto.email,
      accessCode: dto.accessCode,
      redirectPath: dto.redirectPath,
      origin: request.headers.origin,
      ip: clientIpOf(request),
    });
  }

  @Post('email-link/verify')
  @HttpCode(200)
  @ApiOperation({
    operationId: 'verifyEmailSignInLink',
    summary: 'Exchange a one-time sign-in link token for a session',
  })
  @ApiOkResponse({ type: EmailSignInResultDto })
  async verifyEmailSignInLink(
    @Body() dto: EmailSignInVerifyDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<EmailSignInResultDto> {
    const { user, redirectPath } = await this.emailSignIn.verify(dto.token);
    response.cookie(
      SESSION_COOKIE_NAME,
      this.session.sign(user.id),
      this.session.cookieOptions(),
    );
    return { user: await this.authService.toUserDto(user), redirectPath };
  }

  @Get('me')
  @UseGuards(AuthGuard)
  @ApiOperation({ operationId: 'me', summary: 'Get the current session user' })
  @ApiOkResponse({ type: UserDto })
  me(
    @CurrentUser() user: User,
    @Res({ passthrough: true }) response: Response,
  ): Promise<UserDto> {
    response.cookie(
      SESSION_COOKIE_NAME,
      this.session.sign(user.id),
      this.session.cookieOptions(),
    );
    return this.authService.toUserDto(user);
  }

  @Post('logout')
  @HttpCode(204)
  @ApiOperation({ operationId: 'logout', summary: 'Clear the current session' })
  logout(@Res({ passthrough: true }) response: Response): void {
    response.clearCookie(SESSION_COOKIE_NAME, this.session.cookieOptions());
  }
}
