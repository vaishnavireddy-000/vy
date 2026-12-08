import { IsInt, IsNotEmpty, IsOptional, IsString, Max, Min, Matches, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateRuleDto {
  @ApiProperty({ example: 1, description: '0=Sun, 1=Mon, ..., 6=Sat' })
  @IsInt()
  @Min(0)
  @Max(6)
  weekday: number;

  @ApiProperty({ example: '09:00', description: 'HH:mm 24-hour format' })
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: 'startTime must be in HH:mm format' })
  startTime: string;

  @ApiProperty({ example: '17:00', description: 'HH:mm 24-hour format' })
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: 'endTime must be in HH:mm format' })
  endTime: string;

  @ApiPropertyOptional({ example: 30, description: 'Duration in minutes' })
  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(120)
  slotMinutes?: number;
}

export class CreateExceptionDto {
  @ApiProperty({ example: '2026-10-15', description: 'Date in YYYY-MM-DD format' })
  @IsString()
  @IsNotEmpty()
  date: string;

  @ApiProperty({ example: true, description: 'True if doctor is completely unavailable' })
  @IsBoolean()
  isBlocked: boolean;

  @ApiPropertyOptional({ example: '10:00', description: 'Custom start time if not blocked' })
  @IsOptional()
  @IsString()
  startTime?: string;

  @ApiPropertyOptional({ example: '14:00', description: 'Custom end time if not blocked' })
  @IsOptional()
  @IsString()
  endTime?: string;
}
