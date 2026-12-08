import { IsNotEmpty, IsOptional, IsString, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class MedicineItemDto {
  @ApiProperty({ example: 'Amoxicillin 500mg' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: '1 capsule' })
  @IsString()
  @IsNotEmpty()
  dosage: string;

  @ApiProperty({ example: '3 times a day after meals' })
  @IsString()
  @IsNotEmpty()
  frequency: string;

  @ApiProperty({ example: '7 days' })
  @IsString()
  @IsNotEmpty()
  duration: string;
}

export class CreatePrescriptionDto {
  @ApiProperty({ type: [MedicineItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MedicineItemDto)
  medicines: MedicineItemDto[];

  @ApiPropertyOptional({ example: 'Complete entire course of antibiotics. Drink plenty of warm water.' })
  @IsOptional()
  @IsString()
  instructions?: string;
}
