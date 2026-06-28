// src/devices/dto/create-device.dto.ts
import { IsOptional, IsString } from 'class-validator';

export class CreateDeviceDto {
  @IsString()
  id!: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  waterBodyId?: string;
}