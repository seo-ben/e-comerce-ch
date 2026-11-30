import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthService } from '@/auth/auth.service';
import { AuthUserPayload, CurrentUser } from '@/common/decorators/current-user.decorator';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { PrismaService } from '@/prisma/prisma.service';

@ApiTags('Account & Addresses')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@Controller('me')
export class UsersController {
    constructor(
        private prisma: PrismaService,
        private authService: AuthService,
    ) {}

    @Get('addresses')
    listAddresses(@CurrentUser() user: AuthUserPayload) {
        return this.prisma.address.findMany({ where: { userId: user.sub } });
    }

    @Post('addresses')
    createAddress(@CurrentUser() user: AuthUserPayload, @Body() body: Record<string, unknown>) {
        return this.prisma.address.create({
            data: {
                userId: user.sub,
                label: String(body.label || 'Domicile'),
                fullName: String(body.fullName || ''),
                line1: String(body.line1 || ''),
                line2: body.line2 ? String(body.line2) : null,
                city: String(body.city || ''),
                postalCode: String(body.postalCode || ''),
                country: String(body.country || 'FR'),
                phone: String(body.phone || ''),
                isDefaultShipping: Boolean(body.isDefaultShipping),
                isDefaultBilling: Boolean(body.isDefaultBilling),
            },
        });
    }

    @Patch('addresses/:id')
    updateAddress(@CurrentUser() user: AuthUserPayload, @Param('id') id: string, @Body() body: Record<string, unknown>) {
        return this.prisma.address.updateMany({
            where: { id, userId: user.sub },
            data: body,
        });
    }

    @Delete('addresses/:id')
    deleteAddress(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
        return this.prisma.address.deleteMany({ where: { id, userId: user.sub } });
    }

    @Get('export')
    exportRgpdData(@CurrentUser() user: AuthUserPayload) {
        return this.authService.exportMyData(user.sub);
    }
}
