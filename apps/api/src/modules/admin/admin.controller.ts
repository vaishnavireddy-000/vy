import { Controller, Get, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { VerifyDoctorDto, UpdateUserStatusDto, QueryUsersDto, QueryAuditLogsDto } from './dto/admin.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Admin Management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Patch('doctors/:id/verify')
  @ApiOperation({ summary: 'Approve or reject doctor medical board verification' })
  async verifyDoctor(
    @CurrentUser('id') adminId: string,
    @Param('id') doctorId: string,
    @Body() dto: VerifyDoctorDto,
  ) {
    return this.adminService.verifyDoctor(adminId, doctorId, dto);
  }

  @Get('users')
  @ApiOperation({ summary: 'List all registered users with role and status filtering' })
  async listUsers(@Query() query: QueryUsersDto) {
    return this.adminService.listUsers(query);
  }

  @Patch('users/:id/status')
  @ApiOperation({ summary: 'Update user account status (ACTIVE or SUSPENDED)' })
  async updateUserStatus(
    @CurrentUser('id') adminId: string,
    @Param('id') userId: string,
    @Body() dto: UpdateUserStatusDto,
  ) {
    return this.adminService.updateUserStatus(adminId, userId, dto);
  }

  @Get('audit-logs')
  @ApiOperation({ summary: 'Retrieve system audit logs for compliance monitoring' })
  async getAuditLogs(@Query() query: QueryAuditLogsDto) {
    return this.adminService.getAuditLogs(query);
  }
}
