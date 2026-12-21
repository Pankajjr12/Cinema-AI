import { Module } from '@nestjs/common';
import { AdminActivityLogsService } from './admin-activity-logs.service.js';
import { AdminActivityLogsController } from './admin-activity-logs.controller.js';

@Module({
  providers: [AdminActivityLogsService],
  controllers: [AdminActivityLogsController],
  exports: [AdminActivityLogsService]
})
export class AdminActivityLogsModule {}
