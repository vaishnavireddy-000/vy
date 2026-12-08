import { Module } from '@nestjs/common';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';
import { SlotLockService } from '../../common/locks/slot-lock.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { AvailabilityModule } from '../availability/availability.module';

@Module({
  imports: [NotificationsModule, AvailabilityModule],
  controllers: [AppointmentsController],
  providers: [AppointmentsService, SlotLockService],
  exports: [AppointmentsService, SlotLockService],
})
export class AppointmentsModule {}
