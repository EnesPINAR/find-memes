import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReportStatus } from '@prisma/client';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class ApprovePendingMemeDto {
  @ApiPropertyOptional({ description: 'Güncel meme başlığı' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({ type: [String], description: 'Güncel etiketler' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({ description: 'En-boy oranı' })
  @IsOptional()
  @IsNumber()
  aspectRatio?: number;
}

export class RejectPendingMemeDto {
  @ApiPropertyOptional({ description: 'Reddetme sebebi' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class RejectDeleteRequestDto {
  @ApiPropertyOptional({ description: 'Reddetme notu' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class UpdateReportStatusDto {
  @ApiProperty({ enum: ReportStatus, description: 'Yeni rapor durumu' })
  @IsEnum(ReportStatus, { message: 'Geçerli bir rapor durumu giriniz' })
  status: ReportStatus;

  @ApiPropertyOptional({ description: 'Geçersiz sayılma sebebi' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  dismissReason?: string;
}

export class AdminUpdateMemeDto {
  @ApiPropertyOptional({ description: 'Güncel meme başlığı' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({ type: [String], description: 'Güncel etiketler' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}

export class AdminDeleteMemeDto {
  @ApiProperty({ description: 'Silme sebebi (zorunlu)' })
  @IsString()
  @IsNotEmpty({ message: 'Silme sebebi seçilmesi zorunludur' })
  @MaxLength(200)
  reason: string;

  @ApiPropertyOptional({ description: 'Ek açıklama notu' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
