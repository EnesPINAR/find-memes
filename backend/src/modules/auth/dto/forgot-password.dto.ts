import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'enes@gmail.com', description: 'Kayıtlı e-posta adresi' })
  @IsEmail({}, { message: 'Geçerli bir e-posta adresi giriniz' })
  @IsNotEmpty({ message: 'E-posta adresi boş bırakılamaz' })
  email: string;
}

export class ResetPasswordDto {
  @ApiProperty({ example: 'enes@gmail.com', description: 'Kayıtlı e-posta adresi' })
  @IsEmail({}, { message: 'Geçerli bir e-posta adresi giriniz' })
  @IsNotEmpty({ message: 'E-posta adresi boş bırakılamaz' })
  email: string;

  @ApiProperty({ example: '123456', description: '6 haneli doğrulama kodu' })
  @IsString()
  @Matches(/^\d{6}$/, { message: 'Doğrulama kodu 6 haneli rakam olmalıdır' })
  code: string;

  @ApiProperty({ example: 'YeniSifre123!', description: 'Yeni şifre (en az 6 karakter)' })
  @IsString()
  @MinLength(6, { message: 'Yeni şifre en az 6 karakter olmalıdır' })
  @MaxLength(100, { message: 'Yeni şifre en fazla 100 karakter olabilir' })
  newPassword: string;
}
