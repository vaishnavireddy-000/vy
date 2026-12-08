import { IsNotEmpty, IsOptional, IsString, IsIn, IsDateString, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class BookAppointmentDto {
  @ApiProperty({ example: 'doc-cuid-123', description: 'Doctor ID' })
  @IsString()
  @IsNotEmpty({ message: 'Doctor ID is required' })
  doctorId: string;

  @ApiProperty({ example: '2026-10-15T10:00:00.000Z', description: 'UTC ISO start time' })
  @IsDateString({}, { message: 'startAt must be a valid ISO-8601 UTC date string' })
  startAt: string;

  @ApiPropertyOptional({ example: 'Follow-up consultation for blood pressure' })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class RescheduleAppointmentDto {
  @ApiProperty({ example: '2026-10-16T11:00:00.000Z', description: 'New UTC ISO start time' })
  @IsDateString({}, { message: 'newStartAt must be a valid ISO-8601 UTC date string' })
  newStartAt: string;

  @ApiPropertyOptional({ example: 'Rescheduling due to flight delay' })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class CancelAppointmentDto {
  @ApiProperty({ example: 'Schedule conflict, unable to attend' })
  @IsString()
  @IsNotEmpty({ message: 'Cancellation reason is required' })
  reason: string;
}

export class UpdateStatusDto {
  @ApiProperty({ example: 'CONFIRMED', enum: ['CONFIRMED', 'COMPLETED', 'NO_SHOW'] })
  @IsIn(['CONFIRMED', 'COMPLETED', 'NO_SHOW'], {
    message: 'Status must be one of: CONFIRMED, COMPLETED, NO_SHOW',
  })
  status: 'CONFIRMED' | 'COMPLETED' | 'NO_SHOW';
}

export class QueryAppointmentDto {
  @ApiPropertyOptional({ example: 'BOOKED', enum: ['BOOKED', 'CONFIRMED', 'RESCHEDULED', 'CANCELLED', 'COMPLETED', 'NO_SHOW'] })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 10, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}
