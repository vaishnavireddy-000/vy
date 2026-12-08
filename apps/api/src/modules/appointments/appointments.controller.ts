import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { AppointmentsService } from './appointments.service';
import {
  BookAppointmentDto,
  RescheduleAppointmentDto,
  CancelAppointmentDto,
  UpdateStatusDto,
  QueryAppointmentDto,
} from './dto/appointments.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Appointments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Post()
  @Roles('PATIENT')
  @ApiOperation({ summary: 'Book a doctor appointment with concurrency slot locking' })
  @ApiResponse({ status: 201, description: 'Appointment created successfully' })
  @ApiResponse({ status: 409, description: 'Slot is already booked or currently locked' })
  async book(@CurrentUser('id') userId: string, @Body() dto: BookAppointmentDto) {
    return this.appointmentsService.bookAppointment(userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List appointments (filtered by current user role)' })
  async findAll(@CurrentUser() user: any, @Query() query: QueryAppointmentDto) {
    return this.appointmentsService.getAppointments(user, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get appointment details by ID' })
  async findOne(@CurrentUser() user: any, @Param('id') id: string) {
    return this.appointmentsService.getAppointmentById(id, user);
  }

  @Patch(':id/reschedule')
  @Roles('PATIENT', 'DOCTOR')
  @ApiOperation({ summary: 'Atomically reschedule an appointment to a new slot' })
  @ApiResponse({ status: 200, description: 'Rescheduled successfully' })
  @ApiResponse({ status: 422, description: 'Cutoff window passed or invalid status' })
  async reschedule(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: RescheduleAppointmentDto,
  ) {
    return this.appointmentsService.rescheduleAppointment(user.id, user.role, id, dto);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel an appointment (subject to N-hour cutoff window for patients)' })
  @ApiResponse({ status: 200, description: 'Cancelled successfully, slot freed' })
  @ApiResponse({ status: 422, description: 'Cutoff window passed or already in terminal status' })
  async cancel(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: CancelAppointmentDto,
  ) {
    return this.appointmentsService.cancelAppointment(user.id, user.role, id, dto);
  }

  @Patch(':id/status')
  @Roles('DOCTOR', 'ADMIN')
  @ApiOperation({ summary: 'Update appointment lifecycle status (CONFIRMED, COMPLETED, NO_SHOW)' })
  @ApiResponse({ status: 200, description: 'Status updated' })
  @ApiResponse({ status: 422, description: 'Illegal state machine transition' })
  async updateStatus(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: UpdateStatusDto,
  ) {
    return this.appointmentsService.updateStatus(user.id, user.role, id, dto);
  }
}
