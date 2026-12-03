import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';

export class SetNotificationReadDto {
  @ApiPropertyOptional({ description: 'Bildirim okundu durumu', default: true })
  @IsOptional()
  @IsBoolean()
  isRead?: boolean;
}
