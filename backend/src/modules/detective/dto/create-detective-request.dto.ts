import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateDetectiveRequestDto {
  @ApiProperty({ example: 'Gözlüklü köpek bilgisayar başında kod yazıyor' })
  @IsString()
  @IsNotEmpty({ message: 'Başlık boş bırakılamaz' })
  title: string;

  @ApiProperty({ example: 'Ofis koltuğunda oturan gözlüklü bir köpek...' })
  @IsString()
  @IsNotEmpty({ message: 'Açıklama boş bırakılamaz' })
  description: string;

  @ApiPropertyOptional({ example: ['köpek', 'yazılımcı'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}
