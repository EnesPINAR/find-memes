import { Module } from '@nestjs/common';
import { DetectiveController } from './detective.controller';
import { DetectiveService } from './detective.service';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [StorageModule],
  controllers: [DetectiveController],
  providers: [DetectiveService],
  exports: [DetectiveService],
})
export class DetectiveModule {}
