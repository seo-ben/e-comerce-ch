import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsString, Min } from 'class-validator';

export class AddCartItemDto {
    @ApiProperty()
    @IsString()
    variantId: string;

    @ApiProperty({ default: 1 })
    @IsInt()
    @Min(1)
    quantity: number;
}

export class UpdateCartItemDto {
    @ApiProperty()
    @IsInt()
    @Min(0)
    quantity: number;
}

export class ApplyPromoDto {
    @ApiProperty({ example: 'PROMO10' })
    @IsString()
    code: string;
}

export class ApplyGiftCardDto {
    @ApiProperty({ example: 'SM-GIFT-2026-ABCD' })
    @IsString()
    code: string;
}
