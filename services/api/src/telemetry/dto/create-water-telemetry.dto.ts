// src/telemetry/dto/create-water-telemetry.dto.ts
import { IsString, IsNumber, IsObject, IsDateString } from 'class-validator';

export class CreateBiosensorTelemetryDto {
  @IsString()
  deviceId!: string;

  @IsString()
  topic!: string;

  @IsDateString()
  measuredAt!: string;

  @IsNumber()
  rctBaselineOhm!: number;

  @IsNumber()
  rctMeasuredOhm!: number;

  @IsNumber()
  deltaRctPercent!: number;

  @IsNumber()
  concentrationCfuMl!: number;

  @IsNumber()
  lodCfuMl!: number;

  @IsObject()
  payload!: Record<string, unknown>;
}
