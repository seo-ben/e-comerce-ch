import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUserPayload, CurrentUser } from '@/common/decorators/current-user.decorator';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { WishlistService } from './wishlist.service';

@ApiTags('Wishlist')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@Controller('wishlist')
export class WishlistController {
    constructor(private readonly wishlistService: WishlistService) {}

    @Get()
    getWishlist(@CurrentUser() user: AuthUserPayload) {
        return this.wishlistService.getWishlist(user.sub);
    }

    @Post(':productId')
    add(@CurrentUser() user: AuthUserPayload, @Param('productId') productId: string) {
        return this.wishlistService.add(user.sub, productId);
    }

    @Delete(':productId')
    remove(@CurrentUser() user: AuthUserPayload, @Param('productId') productId: string) {
        return this.wishlistService.remove(user.sub, productId);
    }

    @Post('merge')
    merge(@CurrentUser() user: AuthUserPayload, @Body('productIds') productIds: string[]) {
        return this.wishlistService.mergeGuestWishlist(user.sub, productIds ?? []);
    }
}
