import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateDetectiveRequestDto {
  @ApiProperty({ example: 'Gözlüklü köpek bilgisayar başında kod yazıyor' })
  @IsString()
  @IsNotEmpty({ message: 'Başlık boş bırakılamaz' })
  title: string;

  @ApiProperty({ example: 'Ofis koltuğunda oturan gözlüklü bir köpek...' })
  @IsString()
  @IsNotEmpty({ message: 'Açıklama boş bırakılamaz' })
  description: string;
}
