import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthUserPayload } from '@/common/decorators/current-user.decorator';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor() {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: process.env.JWT_ACCESS_SECRET || 'supermade_dev_access_secret_32chars',
        });
    }

    async validate(payload: AuthUserPayload): Promise<AuthUserPayload> {
        return {
            sub: payload.sub,
            email: payload.email,
            role: payload.role,
        };
    }
}
