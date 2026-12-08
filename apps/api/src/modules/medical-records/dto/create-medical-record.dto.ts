import { IsNotEmpty, IsOptional, IsString, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateMedicalRecordDto {
  @ApiProperty({ example: 'Primary Hypertension, Sinus Arrhythmia' })
  @IsString()
  @IsNotEmpty({ message: 'Diagnosis is required' })
  diagnosis: string;

  @ApiProperty({ example: 'Patient advised lifestyle modification and low-sodium diet.' })
  @IsString()
  @IsNotEmpty({ message: 'Clinical notes are required' })
  notes: string;

  @ApiPropertyOptional({ example: ['https://storage.medicare.com/reports/ecg.pdf'] })
  @IsOptional()
  @IsArray()
  attachments?: string[];
}
