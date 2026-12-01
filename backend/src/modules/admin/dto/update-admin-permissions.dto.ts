import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateAdminPermissionsDto {
  @ApiPropertyOptional({ description: 'Meme ekleme isteklerini yönetme yetkisi' })
  @IsOptional()
  @IsBoolean()
  manageUploads?: boolean;

  @ApiPropertyOptional({ description: 'Meme silme taleplerini yönetme yetkisi' })
  @IsOptional()
  @IsBoolean()
  manageDeletes?: boolean;

  @ApiPropertyOptional({ description: 'Önerilen etiketleri yönetme yetkisi' })
  @IsOptional()
  @IsBoolean()
  manageTags?: boolean;

  @ApiPropertyOptional({ description: 'Şikayet / raporları yönetme yetkisi' })
  @IsOptional()
  @IsBoolean()
  manageReports?: boolean;
}
