import { Module } from '@nestjs/common';
import { PromoModule } from '@/promo/promo.module';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';

@Module({
    imports: [PromoModule],
    controllers: [CartController],
    providers: [CartService],
    exports: [CartService],
})
export class CartModule {}
