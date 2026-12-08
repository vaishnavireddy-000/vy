import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MedicalRecordsService } from './medical-records.service';
import { CreateMedicalRecordDto } from './dto/create-medical-record.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Medical Records')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('appointments/:id/records')
export class MedicalRecordsController {
  constructor(private readonly recordsService: MedicalRecordsService) {}

  @Post()
  @Roles('DOCTOR')
  @ApiOperation({ summary: 'Create clinical medical record for completed/confirmed appointment' })
  async create(
    @CurrentUser('id') userId: string,
    @Param('id') appointmentId: string,
    @Body() dto: CreateMedicalRecordDto,
  ) {
    return this.recordsService.createRecord(userId, appointmentId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get medical record for an appointment' })
  async findOne(
    @CurrentUser() user: any,
    @Param('id') appointmentId: string,
  ) {
    return this.recordsService.getRecordByAppointment(user, appointmentId);
  }
}
