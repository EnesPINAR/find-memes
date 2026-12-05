import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'enes_pinar', description: 'Kullanıcı adı' })
  @IsOptional()
  @IsString()
  @MinLength(3, { message: 'Kullanıcı adı en az 3 karakter olmalıdır' })
  @MaxLength(30, { message: 'Kullanıcı adı en fazla 30 karakter olabilir' })
  @Matches(/^[a-zA-Z0-9_]+$/, {
    message: 'Kullanıcı adı sadece harf, rakam ve alt çizgi içerebilir',
  })
  username?: string;

  @ApiPropertyOptional({ example: 'Enes Pınar', description: 'İsim soyisim' })
  @IsOptional()
  @IsString()
  fullName?: string;

  @ApiPropertyOptional({
    example: 'Her duruma uygun bir meme mutlaka vardır 🎯',
    description: 'Biyografi metni',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  bio?: string;

  @ApiPropertyOptional({ example: '🐹', description: 'Profil emojisi' })
  @IsOptional()
  @IsString()
  avatarEmoji?: string;

  @ApiPropertyOptional({ example: '#FFE600', description: 'Avatar arka plan rengi' })
  @IsOptional()
  @IsString()
  avatarBg?: string;

  @ApiPropertyOptional({ example: 'sunburst', description: 'Profil arka plan deseni' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  profileBgPattern?: string;

  @ApiPropertyOptional({ example: 'ocean_blue', description: 'Profil arka plan renk teması' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  profileBgThemeId?: string;

  @ApiPropertyOptional({ example: true, description: 'Bildirim açık/kapalı durumu' })
  @IsOptional()
  @IsBoolean()
  notificationsEnabled?: boolean;
}
