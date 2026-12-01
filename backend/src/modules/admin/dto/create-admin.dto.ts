import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateAdminDto {
  @ApiProperty({ example: 'moderator2@memeinibul.com', description: 'Admin e-posta adresi' })
  @IsEmail({}, { message: 'Geçerli bir e-posta adresi giriniz' })
  email: string;

  @ApiProperty({ example: 'mod_ali', description: 'Benzersiz kullanıcı adı' })
  @IsString()
  @IsNotEmpty({ message: 'Kullanıcı adı boş bırakılamaz' })
  @MinLength(3, { message: 'Kullanıcı adı en az 3 karakter olmalıdır' })
  @MaxLength(30, { message: 'Kullanıcı adı en fazla 30 karakter olabilir' })
  @Matches(/^[a-zA-Z0-9_]+$/, {
    message: 'Kullanıcı adı sadece harf, rakam ve alt çizgi içerebilir',
  })
  username: string;

  @ApiProperty({ example: 'GucluSifre123!', description: 'Admin şifresi (en az 6 karakter)' })
  @IsString()
  @MinLength(6, { message: 'Şifre en az 6 karakter olmalıdır' })
  password: string;

  @ApiProperty({ example: 'Ali Moderatör', description: 'İsim soyisim' })
  @IsString()
  @IsNotEmpty({ message: 'İsim soyisim boş bırakılamaz' })
  fullName: string;

  @ApiPropertyOptional({ example: '🛡️' })
  @IsString()
  @IsOptional()
  avatarEmoji?: string;

  @ApiPropertyOptional({ example: '#EC4899' })
  @IsString()
  @IsOptional()
  avatarBg?: string;
}
