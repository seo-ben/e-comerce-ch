import { Body, Controller, Delete, Get, Patch, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { AuthUserPayload, CurrentUser } from '@/common/decorators/current-user.decorator';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { AuthService } from './auth.service';
import { ForgotPasswordDto, LoginDto, RegisterDto, ResetPasswordDto, UpdateProfileDto } from './dto/auth.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) {}

    @Post('register')
    @ApiOperation({ summary: 'Inscription client' })
    async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
        const result = await this.authService.register(dto);
        this.setRefreshCookie(res, result.refreshToken);
        return { user: result.user, accessToken: result.accessToken };
    }

    @Post('login')
    @Throttle({ default: { limit: 5, ttl: 60_000 } })
    @ApiOperation({ summary: 'Connexion avec limitation de débit' })
    async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
        const result = await this.authService.login(dto);
        this.setRefreshCookie(res, result.refreshToken);
        return { user: result.user, accessToken: result.accessToken };
    }

    @Post('refresh')
    @ApiOperation({ summary: 'Rafraîchir le token d’accès via cookie httpOnly' })
    async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
        const token = req.cookies?.refresh_token || '';
        const tokens = await this.authService.refresh(token);
        this.setRefreshCookie(res, tokens.refreshToken);
        return { accessToken: tokens.accessToken };
    }

    @Post('logout')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    async logout(@CurrentUser() user: AuthUserPayload, @Res({ passthrough: true }) res: Response) {
        res.clearCookie('refresh_token');
        return this.authService.logout(user.sub);
    }

    @Post('forgot-password')
    @Throttle({ default: { limit: 3, ttl: 60_000 } })
    async forgotPassword(@Body() dto: ForgotPasswordDto) {
        return this.authService.forgotPassword(dto);
    }

    @Post('reset-password')
    @Throttle({ default: { limit: 3, ttl: 60_000 } })
    async resetPassword(@Body() dto: ResetPasswordDto) {
        return this.authService.resetPassword(dto);
    }

    @Get('verify-email')
    async verifyEmail(@Query('token') token: string) {
        return this.authService.verifyEmail(token);
    }

    @Get('me')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    async me(@CurrentUser() user: AuthUserPayload) {
        return this.authService.getMe(user.sub);
    }

    @Patch('me')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    async updateMe(@CurrentUser() user: AuthUserPayload, @Body() dto: UpdateProfileDto) {
        return this.authService.updateMe(user.sub, dto);
    }

    @Delete('me')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'RGPD : anonymisation du compte' })
    async deleteMe(@CurrentUser() user: AuthUserPayload, @Res({ passthrough: true }) res: Response) {
        res.clearCookie('refresh_token');
        return this.authService.anonymizeMe(user.sub);
    }

    private setRefreshCookie(res: Response, token: string) {
        res.cookie('refresh_token', token, {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            maxAge: 7 * 24 * 3600 * 1000,
        });
    }
}
