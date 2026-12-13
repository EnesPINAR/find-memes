import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { AdminLockService } from './admin-lock.service';

@Module({
  controllers: [AdminController],
  providers: [AdminService, AdminLockService],
  exports: [AdminService, AdminLockService],
})
export class AdminModule {}
