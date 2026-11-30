import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ThemeMode } from '@prisma/client';
import { IsEmail, IsEnum, IsOptional, IsString, Matches, MinLength } from 'class-validator';

export class RegisterDto {
    @ApiProperty({ example: 'camille@supermade.store' })
    @IsEmail()
    email: string;

    @ApiProperty({ example: 'Supermade2026!' })
    @IsString()
    @MinLength(8)
    @Matches(/^(?=.*[A-Z])(?=.*\d).+$/, {
        message: 'Le mot de passe doit contenir au moins une majuscule et un chiffre.',
    })
    password: string;

    @ApiProperty({ example: 'Camille' })
    @IsString()
    firstName: string;

    @ApiProperty({ example: 'Laurent' })
    @IsString()
    lastName: string;

    @ApiPropertyOptional({ example: '+33600000000' })
    @IsOptional()
    @IsString()
    phone?: string;
}

export class LoginDto {
    @ApiProperty({ example: 'client@supermade.store' })
    @IsEmail()
    email: string;

    @ApiProperty({ example: 'ClientSupermade2026!' })
    @IsString()
    password: string;
}

export class ForgotPasswordDto {
    @ApiProperty({ example: 'client@supermade.store' })
    @IsEmail()
    email: string;
}

export class ResetPasswordDto {
    @ApiProperty()
    @IsString()
    token: string;

    @ApiProperty()
    @IsString()
    @MinLength(8)
    @Matches(/^(?=.*[A-Z])(?=.*\d).+$/)
    newPassword: string;
}

export class UpdateProfileDto {
    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    firstName?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    lastName?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    phone?: string;

    @ApiPropertyOptional({ enum: ['FR', 'EN'] })
    @IsOptional()
    @IsString()
    locale?: string;

    @ApiPropertyOptional({ enum: ThemeMode })
    @IsOptional()
    @IsEnum(ThemeMode)
    theme?: ThemeMode;
}
