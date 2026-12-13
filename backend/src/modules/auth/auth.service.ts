import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { PrismaService } from '../../common/prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/forgot-password.dto';
import { MailService } from './mail.service';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private mailService: MailService,
  ) {}

  async register(dto: RegisterDto) {
    const normalizedEmail = dto.email.toLowerCase().trim();
    const normalizedUsername = dto.username.toLowerCase().trim();

    // Check if user already exists
    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: normalizedEmail }, { username: normalizedUsername }],
      },
    });

    if (existing) {
      if (existing.email === normalizedEmail) {
        throw new ConflictException('Bu e-posta adresi zaten kayıtlı');
      }
      if (existing.username === normalizedUsername) {
        throw new ConflictException('Bu kullanıcı adı zaten alınmış');
      }
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        username: normalizedUsername,
        passwordHash,
        fullName: dto.fullName.trim(),
        bio: dto.bio ?? 'Her duruma uygun bir meme mutlaka vardır 🎯',
        avatarEmoji: dto.avatarEmoji ?? '🐹',
        avatarBg: dto.avatarBg ?? '#FFE600',
      },
      select: {
        id: true,
        email: true,
        username: true,
        fullName: true,
        bio: true,
        avatarEmoji: true,
        avatarBg: true,
        role: true,
        notificationsEnabled: true,
        createdAt: true,
      },
    });

    const sessionId = crypto.randomUUID();
    const tokens = await this.generateTokens(user.id, user.username, user.role, sessionId);
    await this.updateRefreshToken(user.id, tokens.refreshToken, sessionId);

    return {
      user,
      tokens,
    };
  }

  async login(dto: LoginDto) {
    const identifier = dto.identifier.toLowerCase().trim();

    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { username: identifier }],
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Kullanıcı adı veya şifre hatalı');
    }

    const passwordMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatch) {
      throw new UnauthorizedException('Kullanıcı adı veya şifre hatalı');
    }

    const sessionId = crypto.randomUUID();
    const tokens = await this.generateTokens(user.id, user.username, user.role, sessionId);
    await this.updateRefreshToken(user.id, tokens.refreshToken, sessionId);

    const { passwordHash: _, refreshTokenHash: __, activeSessionId: ___, ...userProfile } = user;

    return {
      user: userProfile,
      tokens,
    };
  }

  async refreshTokens(dto: RefreshDto) {
    const refreshSecret = this.configService.get<string>(
      'jwt.refreshSecret',
      'default_jwt_refresh_secret_memeini_2026',
    );

    let payload: any;
    try {
      payload = this.jwtService.verify(dto.refreshToken, {
        secret: refreshSecret,
      });
    } catch {
      throw new UnauthorizedException('Geçersiz veya süresi dolmuş refresh token');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });

    if (!user || !user.isActive || !user.refreshTokenHash) {
      throw new UnauthorizedException('Erişim reddedildi. Lütfen tekrar giriş yapın');
    }

    if (user.activeSessionId && payload.sid !== user.activeSessionId) {
      throw new UnauthorizedException(
        'Bu hesaba başka bir cihazdan giriş yapıldı. Güvenliğiniz için oturumunuz sonlandırıldı.',
      );
    }

    const refreshTokenMatches = await bcrypt.compare(
      dto.refreshToken,
      user.refreshTokenHash,
    );

    if (!refreshTokenMatches) {
      throw new UnauthorizedException('Geçersiz refresh token (kullanılmış veya iptal edilmiş)');
    }

    // Token Rotation: issue brand new access & refresh tokens with new sessionId
    const nextSessionId = crypto.randomUUID();
    const tokens = await this.generateTokens(user.id, user.username, user.role, nextSessionId);
    await this.updateRefreshToken(user.id, tokens.refreshToken, nextSessionId);

    return tokens;
  }

  async logout(userId: string) {
    await this.prisma.user.updateMany({
      where: {
        id: userId,
        OR: [{ refreshTokenHash: { not: null } }, { activeSessionId: { not: null } }],
      },
      data: { refreshTokenHash: null, activeSessionId: null },
    });
    return { message: 'Başarıyla çıkış yapıldı' };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const normalizedEmail = dto.email.toLowerCase().trim();
    const user = await this.prisma.user.findFirst({
      where: {
        email: normalizedEmail,
        isActive: true,
        deletedAt: null,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
      },
    });

    if (user) {
      const code = crypto.randomInt(100000, 1000000).toString();
      const resetCodeHash = await bcrypt.hash(code, 10);
      const resetCodeExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          resetCodeHash,
          resetCodeExpiresAt,
          resetCodeAttempts: 0,
        },
      });

      await this.mailService.sendPasswordResetCode(
        user.email,
        code,
        user.fullName,
      );
    }

    return {
      message:
        'Eğer bu e-posta adresiyle kayıtlı bir hesap varsa 6 haneli doğrulama kodu gönderildi.',
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const normalizedEmail = dto.email.toLowerCase().trim();
    const user = await this.prisma.user.findFirst({
      where: {
        email: normalizedEmail,
        isActive: true,
        deletedAt: null,
      },
      select: {
        id: true,
        resetCodeHash: true,
        resetCodeExpiresAt: true,
        resetCodeAttempts: true,
      },
    });

    if (
      !user ||
      !user.resetCodeHash ||
      !user.resetCodeExpiresAt ||
      user.resetCodeExpiresAt <= new Date()
    ) {
      throw new BadRequestException(
        'Doğrulama kodu geçersiz veya süresi dolmuş. Lütfen yeni kod isteyin.',
      );
    }

    if (user.resetCodeAttempts >= 5) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          resetCodeHash: null,
          resetCodeExpiresAt: null,
          resetCodeAttempts: 0,
        },
      });
      throw new BadRequestException(
        'Çok fazla hatalı deneme yaptınız. Lütfen yeni bir doğrulama kodu isteyin.',
      );
    }

    const codeMatches = await bcrypt.compare(dto.code, user.resetCodeHash);
    if (!codeMatches) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { resetCodeAttempts: { increment: 1 } },
      });
      throw new BadRequestException('Doğrulama kodu hatalı.');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetCodeHash: null,
        resetCodeExpiresAt: null,
        resetCodeAttempts: 0,
        refreshTokenHash: null,
        activeSessionId: null,
      },
    });

    return {
      message:
        'Şifreniz başarıyla güncellendi! Yeni şifrenizle giriş yapabilirsiniz.',
    };
  }

  private async updateRefreshToken(
    userId: string,
    refreshToken: string,
    sessionId: string,
  ) {
    const hash = await bcrypt.hash(refreshToken, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: hash, activeSessionId: sessionId },
    });
  }

  private async generateTokens(
    userId: string,
    username: string,
    role: string,
    sessionId: string,
  ) {
    const accessSecret = this.configService.get<string>(
      'jwt.accessSecret',
      'default_jwt_access_secret_memeini_2026',
    );
    const accessExpiration = this.configService.get<string>(
      'jwt.accessExpiration',
      '15m',
    );
    const refreshSecret = this.configService.get<string>(
      'jwt.refreshSecret',
      'default_jwt_refresh_secret_memeini_2026',
    );
    const refreshExpiration = this.configService.get<string>(
      'jwt.refreshExpiration',
      '30d',
    );

    const payload = { sub: userId, username, role, sid: sessionId };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: accessSecret,
        expiresIn: accessExpiration as any,
      }),
      this.jwtService.signAsync(payload, {
        secret: refreshSecret,
        expiresIn: refreshExpiration as any,
      }),
    ]);

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: accessExpiration,
    };
  }
}
