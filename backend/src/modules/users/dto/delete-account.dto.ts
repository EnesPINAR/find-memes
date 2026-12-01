import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class DeleteAccountDto {
  @ApiProperty({ example: 'GizliSifre123!', description: 'Hesap silme onayı için mevcut şifre' })
  @IsString()
  @IsNotEmpty({ message: 'Onay için mevcut şifrenizi girmelisiniz' })
  password: string;
}
