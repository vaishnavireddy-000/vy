import { Module } from '@nestjs/common';
import { NotificationQueueService } from './queue.service';

@Module({
  providers: [NotificationQueueService],
  exports: [NotificationQueueService],
})
export class NotificationsModule {}
