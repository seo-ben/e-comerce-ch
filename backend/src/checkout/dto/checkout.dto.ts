import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsInt, IsObject, IsOptional, IsString, Min } from 'class-validator';

export class AddressPayloadDto {
    @ApiProperty()
    @IsString()
    fullName: string;

    @ApiProperty()
    @IsString()
    line1: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    line2?: string;

    @ApiProperty()
    @IsString()
    city: string;

    @ApiProperty()
    @IsString()
    postalCode: string;

    @ApiProperty({ default: 'FR' })
    @IsString()
    country: string;

    @ApiProperty()
    @IsString()
    phone: string;
}

export class CheckoutDto {
    @ApiProperty()
    @IsEmail()
    email: string;

    @ApiProperty({ type: AddressPayloadDto })
    @IsObject()
    shippingAddress: AddressPayloadDto;

    @ApiPropertyOptional({ type: AddressPayloadDto })
    @IsOptional()
    @IsObject()
    billingAddress?: AddressPayloadDto;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    shippingMethodId?: string;
}

export class BuyNowDto extends CheckoutDto {
    @ApiProperty()
    @IsString()
    variantId: string;

    @ApiProperty({ default: 1 })
    @IsInt()
    @Min(1)
    quantity: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    promoCode?: string;
}
