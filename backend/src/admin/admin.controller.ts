import { Body, Controller, Delete, Get, Param, Patch, Post, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { OrderStatus, Prisma, ReturnStatus, UserRole } from '@prisma/client';
import { Response } from 'express';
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

    @Post('products')
    createProduct(@CurrentUser() user: AuthUserPayload, @Body() body: Prisma.ProductCreateInput) {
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

    @Post('promo-codes')
    createPromo(@Body() body: Prisma.PromoCodeCreateInput) {
        return this.prisma.promoCode.create({ data: body });
    }

    @Post('tombola/:id/draw')
    drawTombola(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
        return this.adminService.drawTombola(user.sub, id);
    }

    @Get('customers')
    listCustomers() {
        return this.prisma.user.findMany({
            select: { id: true, email: true, firstName: true, lastName: true, role: true, isActive: true, createdAt: true },
            take: 100,
        });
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
}
