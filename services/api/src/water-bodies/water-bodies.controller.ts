import { Controller, Get, Post, Body, Param, Patch, Delete, UseGuards } from '@nestjs/common';
import { WaterBodiesService } from './water-bodies.service';
import { CreateWaterBodyDto } from './dto/create-water-body.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';

@Controller('water-bodies')
export class WaterBodiesController {
  constructor(private readonly service: WaterBodiesService) {}

  // Создание водоёма — только RESEARCHER и ADMIN
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.RESEARCHER, Role.ADMIN)
  @Post()
  create(@Body() dto: CreateWaterBodyDto) {
    return this.service.create(dto);
  }

  // Получение всех водоёмов — все роли
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CLIENT, Role.RESEARCHER, Role.ADMIN)
  @Get()
  getAll() {
    return this.service.getAll();
  }

  // Получение водоёма по ID — все роли
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CLIENT, Role.RESEARCHER, Role.ADMIN)
  @Get(':id')
  getById(@Param('id') id: string) {
    return this.service.getById(id);
  }

  // Редактирование водоёма — RESEARCHER и ADMIN
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.RESEARCHER, Role.ADMIN)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Partial<CreateWaterBodyDto>) {
    return this.service.update(id, dto);
  }

  // Удаление водоёма — RESEARCHER и ADMIN
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.RESEARCHER, Role.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}