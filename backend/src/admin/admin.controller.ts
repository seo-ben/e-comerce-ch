import {
    BadRequestException,
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
    Res,
    UploadedFile,
    UseGuards,
    UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { OrderStatus, Prisma, ReturnStatus, UserRole } from '@prisma/client';
import { Response } from 'express';
import * as fs from 'fs';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { AuthUserPayload, CurrentUser } from '@/common/decorators/current-user.decorator';
import { Roles } from '@/common/decorators/roles.decorator';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';
import { PrismaService } from '@/prisma/prisma.service';
import { UploadsService } from '@/uploads/uploads.service';
import { AdminService } from './admin.service';

@ApiTags('Admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.MANAGER)
@ApiBearerAuth()
@Controller('admin')
export class AdminController {
    constructor(
        private readonly adminService: AdminService,
        private readonly prisma: PrismaService,
        private readonly uploadsService: UploadsService,
    ) {}

    @Get('dashboard')
    dashboard() {
        return this.adminService.getDashboardStats();
    }

    @Post('uploads/signed-url')
    signedUploadUrl(@Body() body: { filename: string; contentType: string }) {
        return this.uploadsService.createSignedUploadUrl(body.filename, body.contentType);
    }

    @Post('uploads/image')
    @UseInterceptors(
        FileInterceptor('file', {
            storage: diskStorage({
                destination: (_req, _file, cb) => {
                    const dir = join(process.cwd(), 'public', 'uploads');
                    fs.mkdirSync(dir, { recursive: true });
                    cb(null, dir);
                },
                filename: (_req, file, cb) => {
                    const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
                    cb(null, `product-${unique}${extname(file.originalname) || '.jpg'}`);
                },
            }),
            limits: { fileSize: 5 * 1024 * 1024 },
        }),
    )
    uploadImage(@UploadedFile() file?: { filename: string }) {
        if (!file) {
            throw new BadRequestException({ code: 'NO_FILE', message: 'Aucun fichier reçu.' });
        }
        const baseUrl = process.env.APP_URL || 'http://127.0.0.1:3001';
        return { url: `${baseUrl}/uploads/${file.filename}` };
    }

    @Get('products')
    listProducts() {
        return this.prisma.product.findMany({
            include: { category: true, images: { where: { isPrimary: true }, take: 1 }, variants: true },
            orderBy: { createdAt: 'desc' },
            take: 200,
        });
    }

    @Post('products')
    createProduct(
        @CurrentUser() user: AuthUserPayload,
        @Body()
        body: {
            sku: string;
            slug: string;
            nameFr: string;
            nameEn?: string;
            descriptionFr?: string;
            categoryId: string;
            gender?: 'MEN' | 'WOMEN' | 'UNISEX';
            basePrice: number;
            discountPercent?: number;
            material?: string;
            imageUrl?: string;
            initialStock?: number;
            isNew?: boolean;
            isBestSeller?: boolean;
            isOnSale?: boolean;
        },
    ) {
        return this.adminService.createProduct(user.sub, body);
    }

    @Patch('products/:id')
    updateProduct(@CurrentUser() user: AuthUserPayload, @Param('id') id: string, @Body() body: Prisma.ProductUpdateInput) {
        return this.adminService.updateProduct(user.sub, id, body);
    }

    @Delete('products/:id')
    deleteProduct(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
        return this.adminService.deleteProduct(user.sub, id);
    }

    @Patch('variants/:id/stock')
    adjustStock(@CurrentUser() user: AuthUserPayload, @Param('id') id: string, @Body('delta') delta: number) {
        return this.adminService.adjustStock(user.sub, id, delta);
    }

    @Get('orders')
    listOrders() {
        return this.prisma.order.findMany({ include: { items: true }, orderBy: { createdAt: 'desc' }, take: 100 });
    }

    @Patch('orders/:id/status')
    updateOrderStatus(
        @CurrentUser() user: AuthUserPayload,
        @Param('id') id: string,
        @Body() body: { status: OrderStatus; trackingNumber?: string; carrier?: string },
    ) {
        return this.adminService.updateOrderStatus(user.sub, id, body.status, body.trackingNumber, body.carrier);
    }

    @Post('orders/:id/refund')
    refundOrder(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
        return this.adminService.refundOrder(user.sub, id);
    }

    @Patch('returns/:id')
    handleReturn(@CurrentUser() user: AuthUserPayload, @Param('id') id: string, @Body('status') status: ReturnStatus) {
        return this.adminService.handleReturn(user.sub, id, status);
    }

    @Get('promo-codes')
    listPromos() {
        return this.prisma.promoCode.findMany({ orderBy: { code: 'asc' } });
    }

    @Post('promo-codes')
    createPromo(@Body() body: Prisma.PromoCodeCreateInput) {
        return this.prisma.promoCode.create({
            data: { ...body, code: String(body.code).toUpperCase(), appliesToCategoryIds: body.appliesToCategoryIds ?? [] },
        });
    }

    @Patch('promo-codes/:id')
    updatePromo(@Param('id') id: string, @Body() body: Prisma.PromoCodeUpdateInput) {
        return this.prisma.promoCode.update({ where: { id }, data: body });
    }

    @Delete('promo-codes/:id')
    deletePromo(@Param('id') id: string) {
        return this.prisma.promoCode.delete({ where: { id } });
    }

    @Get('tombola')
    listTombola() {
        return this.prisma.tombolaCampaign.findMany({
            include: { _count: { select: { entries: true } } },
            orderBy: { startsAt: 'desc' },
        });
    }

    @Post('tombola/:id/draw')
    drawTombola(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
        return this.adminService.drawTombola(user.sub, id);
    }

    @Get('customers')
    listCustomers() {
        return this.prisma.user.findMany({
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                role: true,
                loyaltyPoints: true,
                isActive: true,
                createdAt: true,
            },
            orderBy: { createdAt: 'desc' },
            take: 100,
        });
    }

    @Patch('customers/:id')
    updateCustomer(@Param('id') id: string, @Body() body: { isActive?: boolean }) {
        return this.prisma.user.update({ where: { id }, data: { isActive: body.isActive } });
    }

    @Get('export/:entity')
    async exportCsv(@Param('entity') entity: 'orders' | 'products' | 'customers', @Res() res: Response) {
        const csv = await this.adminService.exportCsv(entity);
        res.set({
            'Content-Type': 'text/csv',
            'Content-Disposition': `attachment; filename="${entity}.csv"`,
        });
        res.send(csv);
    }

    @Post('import/products')
    importProducts(@CurrentUser() user: AuthUserPayload, @Body('csv') csv: string) {
        return this.adminService.importProductsCsv(user.sub, csv);
    }

    @Get('audit-logs')
    auditLogs() {
        return this.adminService.getAuditLogs();
    }

    @Get('marquee')
    listMarquee() {
        return this.adminService.listMarqueeItems();
    }

    @Post('marquee')
    createMarquee(
        @CurrentUser() user: AuthUserPayload,
        @Body() body: { label: string; url: string; color?: string; position?: number; isActive?: boolean },
    ) {
        return this.adminService.createMarqueeItem(user.sub, body);
    }

    @Patch('marquee/:id')
    updateMarquee(
        @CurrentUser() user: AuthUserPayload,
        @Param('id') id: string,
        @Body() body: { label?: string; url?: string; color?: string; position?: number; isActive?: boolean },
    ) {
        return this.adminService.updateMarqueeItem(user.sub, id, body);
    }

    @Delete('marquee/:id')
    deleteMarquee(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
        return this.adminService.deleteMarqueeItem(user.sub, id);
    }
}
