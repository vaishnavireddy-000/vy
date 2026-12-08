import { Controller, Get, Put, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DoctorsService } from './doctors.service';
import { DoctorQueryDto, UpdateDoctorDto } from './dto/doctor-query.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Doctors')
@Controller('doctors')
export class DoctorsController {
  constructor(private readonly doctorsService: DoctorsService) {}

  @Get()
  @ApiOperation({ summary: 'Search and filter doctors with pagination' })
  async searchDoctors(@Query() query: DoctorQueryDto) {
    return this.doctorsService.searchDoctors(query);
  }

  @Get('me/calendar')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('DOCTOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current doctor calendar appointments between dates' })
  async getDoctorCalendar(
    @CurrentUser('id') userId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.doctorsService.getDoctorCalendar(userId, from, to);
  }

  @Put('me')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('DOCTOR')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update current doctor professional profile' })
  async updateDoctorProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateDoctorDto,
  ) {
    return this.doctorsService.updateDoctorProfile(userId, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get doctor details and schedule summary' })
  async getDoctorById(@Param('id') id: string) {
    return this.doctorsService.getDoctorById(id);
  }

  @Get(':id/slots')
  @ApiOperation({ summary: 'Calculate and return available consultation slots for a date (YYYY-MM-DD)' })
  async getDoctorSlots(
    @Param('id') id: string,
    @Query('date') date: string,
  ) {
    return this.doctorsService.getDoctorSlots(id, date);
  }
}
