import { ApiPropertyOptional } from '@nestjs/swagger';
import { FitType, Gender, PatternType, SizeCode } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class ProductQueryDto {
    @ApiPropertyOptional({ enum: Gender })
    @IsOptional()
    @IsEnum(Gender)
    gender?: Gender;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    categorySlug?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    type?: string;

    @ApiPropertyOptional({ description: 'Prix minimum en centimes' })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(0)
    minPrice?: number;

    @ApiPropertyOptional({ description: 'Budget maximum en centimes' })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(0)
    maxPrice?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    color?: string;

    @ApiPropertyOptional({ enum: SizeCode })
    @IsOptional()
    @IsEnum(SizeCode)
    size?: SizeCode;

    @ApiPropertyOptional({ enum: FitType })
    @IsOptional()
    @IsEnum(FitType)
    fit?: FitType;

    @ApiPropertyOptional({ enum: PatternType })
    @IsOptional()
    @IsEnum(PatternType)
    pattern?: PatternType;

    @ApiPropertyOptional()
    @IsOptional()
    @Transform(({ value }) => value === 'true' || value === true)
    @IsBoolean()
    isNew?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @Transform(({ value }) => value === 'true' || value === true)
    @IsBoolean()
    isBestSeller?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @Transform(({ value }) => value === 'true' || value === true)
    @IsBoolean()
    isOnSale?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    q?: string;

    @ApiPropertyOptional({ enum: ['newest', 'price_asc', 'price_desc', 'popular'] })
    @IsOptional()
    @IsString()
    sort?: 'newest' | 'price_asc' | 'price_desc' | 'popular' = 'newest';

    @ApiPropertyOptional({ default: 1 })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page?: number = 1;

    @ApiPropertyOptional({ default: 12, enum: [12, 24, 48] })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(48)
    limit?: number = 12;
}

export class CreateReviewDto {
    @IsInt()
    @Min(1)
    @Max(5)
    rating: number;

    @IsString()
    comment: string;
}
