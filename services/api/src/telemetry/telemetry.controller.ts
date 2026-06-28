// src/telemetry/telemetry.controller.ts
import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { TelemetryService } from './telemetry.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';
import { CreateBiosensorTelemetryDto } from './dto/create-water-telemetry.dto';

@Controller('telemetry')
export class TelemetryController {
  constructor(private readonly service: TelemetryService) {}

  // CLIENT может просматривать, RESEARCHER и ADMIN видят все
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CLIENT, Role.RESEARCHER, Role.ADMIN)
  @Get()
  getAll() {
    return this.service.getAll();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CLIENT, Role.RESEARCHER, Role.ADMIN)
  @Get('device/:deviceId')
  getByDevice(@Param('deviceId') deviceId: string) {
    return this.service.getByDevice(deviceId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.RESEARCHER, Role.ADMIN)
  @Post('record')
  record(@Body() dto: CreateBiosensorTelemetryDto) {
    return this.service.record(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.RESEARCHER, Role.ADMIN)
  @Get('waterbody/:waterBodyId')
  getByWaterBody(@Param('waterBodyId') waterBodyId: string) {
    return this.service.getByWaterBody(waterBodyId);
  }
}
