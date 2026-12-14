import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { AdminLockService } from './admin-lock.service';
import { CeoAnalyticsService } from './ceo-analytics.service';

@Module({
  controllers: [AdminController],
  providers: [AdminService, AdminLockService, CeoAnalyticsService],
  exports: [AdminService, AdminLockService, CeoAnalyticsService],
})
export class AdminModule {}
