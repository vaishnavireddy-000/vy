import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('System Health')
@Controller()
export class AppController {
  @Get()
  @ApiOperation({ summary: 'Health check and API system status' })
  @ApiResponse({ status: 200, description: 'API status overview' })
  getHealth() {
    return {
      name: 'Medicare Doctor Appointment Management API',
      version: '1.0.0',
      status: 'healthy',
      timestamp: new Date().toISOString(),
      documentation: '/api/docs',
      endpoints: {
        auth: '/api/v1/auth',
        doctors: '/api/v1/doctors',
        patients: '/api/v1/patients',
        appointments: '/api/v1/appointments',
        admin: '/api/v1/admin',
      },
    };
  }
}
