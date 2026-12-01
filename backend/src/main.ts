import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as compression from 'compression';
import * as cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { join } from 'path';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
    const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true, bufferLogs: true });

    app.useLogger(app.get(Logger));
    app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
    app.use(compression());
    app.use(cookieParser());

    app.useStaticAssets(join(process.cwd(), 'public'));

    const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:8000,http://127.0.0.1:8000')
        .split(',')
        .map((o) => o.trim());

    app.enableCors({
        origin: process.env.NODE_ENV === 'production' ? allowedOrigins : true,
        credentials: true,
    });

    app.setGlobalPrefix('api/v1', { exclude: ['health'] });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.useGlobalFilters(new AllExceptionsFilter());

    const swaggerConfig = new DocumentBuilder()
        .setTitle('Supermade E-Commerce API')
        .setDescription('API REST complète de la boutique streetwear Supermade')
        .setVersion('1.0')
        .addBearerAuth()
        .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);

    const port = Number(process.env.PORT || 3001);
    await app.listen(port);
}

bootstrap();
