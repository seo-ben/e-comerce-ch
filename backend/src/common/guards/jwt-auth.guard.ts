import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}

@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
    handleRequest<TUser = unknown>(_err: unknown, user: TUser): TUser | null {
        return user || null;
    }

    canActivate(context: ExecutionContext) {
        return super.canActivate(context);
    }
}
