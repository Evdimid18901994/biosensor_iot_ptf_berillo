// src/devices/devices.controller.ts
import { Controller, Get, Post, Patch, Body, Param, UseGuards } from '@nestjs/common';
import { DevicesService } from './devices.service';
import { CreateDeviceDto } from './dto/create-device.dto';
import { UpdateDeviceDto } from './dto/update-device.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';

@Controller('devices')
export class DevicesController {
  constructor(private readonly service: DevicesService) {}

  // Только RESEARCHER и ADMIN могут создавать устройства
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.RESEARCHER, Role.ADMIN)
  @Post()
  create(@Body() dto: CreateDeviceDto) {
    return this.service.create(dto);
  }

  // Все роли могут смотреть список устройств
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CLIENT, Role.RESEARCHER, Role.ADMIN)
  @Get()
  getAll() {
    return this.service.getAll();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.RESEARCHER, Role.ADMIN)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateDeviceDto) {
    return this.service.update(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CLIENT, Role.RESEARCHER, Role.ADMIN)
  @Get('by-waterbody/:waterBodyId')
  getByWaterBody(@Param('waterBodyId') waterBodyId: string) {
    return this.service.getByWaterBody(waterBodyId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CLIENT, Role.RESEARCHER, Role.ADMIN)
  @Get(':id')
  getById(@Param('id') id: string) {
    return this.service.getById(id);
  }
}