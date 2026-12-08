import { Controller, Get, Post, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AvailabilityService } from './availability.service';
import { CreateRuleDto, CreateExceptionDto } from './dto/create-rule.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Doctor Availability')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('doctors/me/availability')
export class AvailabilityController {
  constructor(private readonly availabilityService: AvailabilityService) {}

  @Get()
  @Roles('DOCTOR')
  @ApiOperation({ summary: 'Get current doctor weekly rules and exceptions' })
  async getAvailability(@CurrentUser('id') userId: string) {
    return this.availabilityService.getDoctorAvailability(userId);
  }

  @Post('rules')
  @Roles('DOCTOR')
  @ApiOperation({ summary: 'Create or update a weekly availability schedule rule' })
  async createRule(@CurrentUser('id') userId: string, @Body() dto: CreateRuleDto) {
    return this.availabilityService.createRule(userId, dto);
  }

  @Delete('rules/:id')
  @Roles('DOCTOR')
  @ApiOperation({ summary: 'Delete a weekly availability rule' })
  async deleteRule(@CurrentUser('id') userId: string, @Param('id') ruleId: string) {
    return this.availabilityService.deleteRule(userId, ruleId);
  }

  @Post('exceptions')
  @Roles('DOCTOR')
  @ApiOperation({ summary: 'Add a blocked date or custom hours exception' })
  async createException(@CurrentUser('id') userId: string, @Body() dto: CreateExceptionDto) {
    return this.availabilityService.createException(userId, dto);
  }

  @Delete('exceptions/:id')
  @Roles('DOCTOR')
  @ApiOperation({ summary: 'Remove a date exception' })
  async deleteException(@CurrentUser('id') userId: string, @Param('id') exceptionId: string) {
    return this.availabilityService.deleteException(userId, exceptionId);
  }
}
