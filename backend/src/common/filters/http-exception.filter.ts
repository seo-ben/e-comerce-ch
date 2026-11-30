import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
    catch(exception: unknown, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();

        let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
        let code = 'INTERNAL_SERVER_ERROR';
        let message = 'Une erreur interne est survenue.';
        let details: unknown = undefined;

        if (exception instanceof HttpException) {
            statusCode = exception.getStatus();
            const res = exception.getResponse();
            if (typeof res === 'string') {
                message = res;
                code = HttpStatus[statusCode] || 'HTTP_ERROR';
            } else if (typeof res === 'object' && res !== null) {
                const obj = res as Record<string, unknown>;
                message = (obj.message as string) || message;
                code = (obj.code as string) || (obj.error as string) || HttpStatus[statusCode] || 'HTTP_ERROR';
                if (Array.isArray(obj.message)) {
                    details = obj.message;
                    message = 'Erreur de validation des données.';
                    code = 'VALIDATION_ERROR';
                } else if (obj.details) {
                    details = obj.details;
                }
            }
        }

        response.status(statusCode).json({
            statusCode,
            code,
            message,
            ...(details !== undefined ? { details } : {}),
        });
    }
}
