import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PrescriptionsService } from './prescriptions.service';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Prescriptions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('appointments/:id/prescriptions')
export class PrescriptionsController {
  constructor(private readonly prescriptionsService: PrescriptionsService) {}

  @Post()
  @Roles('DOCTOR')
  @ApiOperation({ summary: 'Issue a structured prescription for an appointment' })
  async create(
    @CurrentUser('id') userId: string,
    @Param('id') appointmentId: string,
    @Body() dto: CreatePrescriptionDto,
  ) {
    return this.prescriptionsService.createPrescription(userId, appointmentId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get prescription for an appointment' })
  async findOne(
    @CurrentUser() user: any,
    @Param('id') appointmentId: string,
  ) {
    return this.prescriptionsService.getPrescriptionByAppointment(user, appointmentId);
  }
}
