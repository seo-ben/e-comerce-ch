import {
    ConflictException,
    ForbiddenException,
    Injectable,
    NotFoundException,
    UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import * as crypto from 'crypto';
import { MailService } from '@/mail/mail.service';
import { PrismaService } from '@/prisma/prisma.service';
import { ForgotPasswordDto, LoginDto, RegisterDto, ResetPasswordDto, UpdateProfileDto } from './dto/auth.dto';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

@Injectable()
export class AuthService {
    constructor(
        private prisma: PrismaService,
        private jwtService: JwtService,
        private mailService: MailService,
    ) {}

    async register(dto: RegisterDto) {
        const existing = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
        if (existing) {
            throw new ConflictException({ code: 'EMAIL_EXISTS', message: 'Cet e-mail est déjà utilisé.' });
        }

        const passwordHash = await argon2.hash(dto.password);
        const verifyToken = crypto.randomBytes(24).toString('hex');

        const user = await this.prisma.user.create({
            data: {
                email: dto.email.toLowerCase(),
                passwordHash,
                firstName: dto.firstName,
                lastName: dto.lastName,
                phone: dto.phone,
                verifyToken,
            },
        });

        await this.mailService.sendTemplate(
            user.email,
            'welcome',
            {
                firstName: user.firstName,
                verifyUrl: `${process.env.APP_URL || 'http://localhost:3001'}/api/v1/auth/verify-email?token=${verifyToken}`,
            },
            user.locale === 'EN' ? 'EN' : 'FR',
        );

        const tokens = await this.issueTokens(user.id, user.email, user.role);
        return {
            user: this.sanitizeUser(user),
            ...tokens,
        };
    }

    async login(dto: LoginDto) {
        const user = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
        if (!user || user.deletedAt || !user.isActive) {
            throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS', message: 'Identifiants invalides.' });
        }

        if (user.lockedUntil && user.lockedUntil > new Date()) {
            throw new ForbiddenException({
                code: 'ACCOUNT_LOCKED',
                message: 'Compte temporairement verrouillé suite à plusieurs tentatives échouées.',
            });
        }

        const valid = await argon2.verify(user.passwordHash, dto.password);
        if (!valid) {
            const failed = user.failedLoginCount + 1;
            await this.prisma.user.update({
                where: { id: user.id },
                data: {
                    failedLoginCount: failed,
                    lockedUntil: failed >= MAX_FAILED_ATTEMPTS ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null,
                },
            });
            throw new UnauthorizedException({ code: 'INVALID_CREDENTIALS', message: 'Identifiants invalides.' });
        }

        await this.prisma.user.update({
            where: { id: user.id },
            data: { failedLoginCount: 0, lockedUntil: null },
        });

        const tokens = await this.issueTokens(user.id, user.email, user.role);
        return {
            user: this.sanitizeUser(user),
            ...tokens,
        };
    }

    async refresh(refreshToken: string) {
        try {
            const payload = await this.jwtService.verifyAsync<{ sub: string; email: string; role: string }>(
                refreshToken,
                { secret: process.env.JWT_REFRESH_SECRET || 'supermade_dev_refresh_secret_32chars' },
            );
            const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
            if (!user || !user.refreshTokenHash || user.deletedAt) {
                throw new UnauthorizedException({ code: 'INVALID_REFRESH', message: 'Session expirée.' });
            }
            const matches = await argon2.verify(user.refreshTokenHash, refreshToken);
            if (!matches) {
                throw new UnauthorizedException({ code: 'INVALID_REFRESH', message: 'Session invalide.' });
            }
            return this.issueTokens(user.id, user.email, user.role);
        } catch {
            throw new UnauthorizedException({ code: 'INVALID_REFRESH', message: 'Session invalide.' });
        }
    }

    async logout(userId: string) {
        await this.prisma.user.update({
            where: { id: userId },
            data: { refreshTokenHash: null },
        });
        return { success: true };
    }

    async verifyEmail(token: string) {
        const user = await this.prisma.user.findFirst({ where: { verifyToken: token } });
        if (!user) {
            throw new NotFoundException({ code: 'INVALID_TOKEN', message: 'Jeton de vérification invalide.' });
        }
        await this.prisma.user.update({
            where: { id: user.id },
            data: { emailVerifiedAt: new Date(), verifyToken: null },
        });
        return { verified: true };
    }

    async forgotPassword(dto: ForgotPasswordDto) {
        const user = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
        if (user && !user.deletedAt) {
            const resetToken = crypto.randomBytes(20).toString('hex');
            await this.prisma.user.update({
                where: { id: user.id },
                data: { resetToken, resetTokenExp: new Date(Date.now() + 3600_000) },
            });
            await this.mailService.sendTemplate(user.email, 'reset-password', { token: resetToken });
        }
        return { message: 'Si ce compte existe, un e-mail de réinitialisation a été envoyé.' };
    }

    async resetPassword(dto: ResetPasswordDto) {
        const user = await this.prisma.user.findFirst({
            where: { resetToken: dto.token, resetTokenExp: { gt: new Date() } },
        });
        if (!user) {
            throw new UnauthorizedException({ code: 'INVALID_RESET_TOKEN', message: 'Jeton expiré ou invalide.' });
        }
        const passwordHash = await argon2.hash(dto.newPassword);
        await this.prisma.user.update({
            where: { id: user.id },
            data: { passwordHash, resetToken: null, resetTokenExp: null, refreshTokenHash: null },
        });
        return { success: true };
    }

    async getMe(userId: string) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            include: { addresses: true },
        });
        if (!user || user.deletedAt) {
            throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'Utilisateur introuvable.' });
        }
        return this.sanitizeUser(user);
    }

    async updateMe(userId: string, dto: UpdateProfileDto) {
        const user = await this.prisma.user.update({
            where: { id: userId },
            data: dto,
        });
        return this.sanitizeUser(user);
    }

    async anonymizeMe(userId: string) {
        const anonEmail = `deleted_${userId}@anonymized.supermade.local`;
        await this.prisma.user.update({
            where: { id: userId },
            data: {
                email: anonEmail,
                firstName: 'Anonyme',
                lastName: 'RGPD',
                phone: null,
                refreshTokenHash: null,
                isActive: false,
                deletedAt: new Date(),
            },
        });
        return { anonymized: true };
    }

    async exportMyData(userId: string) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            include: {
                addresses: true,
                orders: { include: { items: true } },
                wishlistItems: true,
                loyaltyTransactions: true,
            },
        });
        if (!user) throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'Utilisateur introuvable.' });
        return this.sanitizeUser(user);
    }

    private async issueTokens(userId: string, email: string, role: string) {
        const payload = { sub: userId, email, role };
        const [accessToken, refreshToken] = await Promise.all([
            this.jwtService.signAsync(payload, {
                secret: process.env.JWT_ACCESS_SECRET || 'supermade_dev_access_secret_32chars',
                expiresIn: (process.env.JWT_ACCESS_EXPIRES_IN || '15m') as '15m',
            }),
            this.jwtService.signAsync(payload, {
                secret: process.env.JWT_REFRESH_SECRET || 'supermade_dev_refresh_secret_32chars',
                expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || '7d') as '7d',
            }),
        ]);
        const refreshTokenHash = await argon2.hash(refreshToken);
        await this.prisma.user.update({ where: { id: userId }, data: { refreshTokenHash } });
        return { accessToken, refreshToken };
    }

    private sanitizeUser<T extends { passwordHash?: string; refreshTokenHash?: string | null; verifyToken?: string | null; resetToken?: string | null }>(
        user: T,
    ) {
        const { passwordHash: _p, refreshTokenHash: _r, verifyToken: _v, resetToken: _rt, ...safe } = user;
        return safe;
    }
}
