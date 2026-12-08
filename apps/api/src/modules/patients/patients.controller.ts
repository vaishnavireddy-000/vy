import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { PatientsService } from './patients.service';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Patients')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('patients')
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Get('me')
  @Roles('PATIENT')
  @ApiOperation({ summary: 'Get current patient profile' })
  async getProfile(@CurrentUser('id') userId: string) {
    return this.patientsService.getProfile(userId);
  }

  @Put('me')
  @Roles('PATIENT')
  @ApiOperation({ summary: 'Update current patient profile' })
  async updateProfile(@CurrentUser('id') userId: string, @Body() dto: UpdatePatientDto) {
    return this.patientsService.updateProfile(userId, dto);
  }

  @Get('me/records')
  @Roles('PATIENT')
  @ApiOperation({ summary: 'Get all medical records and prescriptions for the logged-in patient' })
  async getMyRecords(@CurrentUser('id') userId: string) {
    return this.patientsService.getMyRecords(userId);
  }
}
