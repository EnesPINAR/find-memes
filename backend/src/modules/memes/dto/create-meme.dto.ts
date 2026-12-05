import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateMemeDto {
  @ApiProperty({ example: 'Cuma Akşamı Kod Pushlayınca', description: 'Meme başlığı' })
  @IsString()
  @IsNotEmpty({ message: 'Başlık alanı boş bırakılamaz' })
  title: string;

  @ApiProperty({
    example: 'yazılımcı,kod,bug,cuma',
    description: 'Virgülle ayrılmış etiketler listesi veya dizi',
  })
  @IsString()
  @IsNotEmpty({ message: 'En az bir etiket eklemelisiniz' })
  tags: string;

  @ApiPropertyOptional({
    example: 0.75,
    description: 'Genişlik / Yükseklik oranı (Otomatik hesaplanabilir, isteğe bağlı)',
  })
  @IsOptional()
  aspectRatio?: number;

  @ApiPropertyOptional({
    example: 'https://images.unsplash.com/...',
    description: 'Medya doğrudan URL olarak verilmişse',
  })
  @IsOptional()
  @IsString()
  mediaUrl?: string;

  @ApiPropertyOptional({
    example: 'IMAGE',
    description: 'IMAGE veya VIDEO',
  })
  @IsOptional()
  @IsString()
  mediaType?: 'IMAGE' | 'VIDEO';

  @ApiPropertyOptional({
    description: 'Kaydırmalı (çoklu medya) meme için JSON slayt dizisi',
  })
  @IsOptional()
  @IsString()
  mediaItems?: string;

  @ApiPropertyOptional({
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    description: 'Meme Dedektifi önerisinden ekleniyorsa ilgili öneri ID',
  })
  @IsOptional()
  @IsString()
  detectiveSuggestionId?: string;
}
