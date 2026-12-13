import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../common/prisma/prisma.service';

export interface JwtPayload {
  sub: string;
  username: string;
  role: string;
  sid?: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('jwt.accessSecret', 'default_jwt_access_secret_memeini_2026'),
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        username: true,
        fullName: true,
        bio: true,
        avatarEmoji: true,
        avatarBg: true,
        role: true,
        adminPermissions: true,
        notificationsEnabled: true,
        isActive: true,
        activeSessionId: true,
        createdAt: true,
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Hesap pasife alınmış veya oturum geçersiz');
    }

    if (user.activeSessionId && payload.sid !== user.activeSessionId) {
      throw new UnauthorizedException(
        'Bu hesaba başka bir cihazdan giriş yapıldı. Güvenliğiniz için oturumunuz sonlandırıldı.',
      );
    }

    const { activeSessionId: _, ...safeUser } = user;
    return safeUser;
  }
}
