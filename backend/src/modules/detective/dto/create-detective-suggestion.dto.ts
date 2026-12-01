import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateDetectiveSuggestionDto {
  @ApiProperty({ example: '/uploads/memes/example.webp' })
  @IsString()
  @IsNotEmpty({ message: 'Meme görseli veya bağlantısı zorunludur' })
  memeUrl: string;

  @ApiPropertyOptional({ example: 'Kod Yazan Köpek' })
  @IsOptional()
  @IsString()
  memeTitle?: string;

  @ApiPropertyOptional({ example: 'Aradığın meme bu olabilir!' })
  @IsOptional()
  @IsString()
  comment?: string;
}
