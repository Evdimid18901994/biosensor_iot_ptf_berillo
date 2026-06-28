// src/devices/devices.service.ts
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDeviceDto } from './dto/create-device.dto';
import { UpdateDeviceDto } from './dto/update-device.dto';

@Injectable()
export class DevicesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateDeviceDto) {
    const existingDevice = await this.prisma.device.findUnique({
      where: { id: dto.id },
      select: { id: true },
    });
    if (existingDevice) {
      throw new ConflictException(`Биосенсор с ID ${dto.id} уже существует`);
    }

    if (dto.waterBodyId) {
      const waterBody = await this.prisma.waterBody.findUnique({
        where: { id: dto.waterBodyId },
      });
      if (!waterBody) {
        throw new NotFoundException(`Водоём с id ${dto.waterBodyId} не найден`);
      }
    }
    return this.prisma.device.create({
      data: {
        id: dto.id,
        name: dto.name,
        description: dto.description,
        waterBodyId: dto.waterBodyId,
      },
    });
  }

  async update(id: string, dto: UpdateDeviceDto) {
    const device = await this.prisma.device.findUnique({ where: { id } });
    if (!device) {
      throw new NotFoundException(`Устройство с id ${id} не найдено`);
    }
    if (dto.waterBodyId) {
      const waterBody = await this.prisma.waterBody.findUnique({
        where: { id: dto.waterBodyId },
      });
      if (!waterBody) {
        throw new NotFoundException(`Водоём с id ${dto.waterBodyId} не найден`);
      }
    }
    return this.prisma.device.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.waterBodyId !== undefined && { waterBodyId: dto.waterBodyId }),
      },
      include: { waterBody: true },
    });
  }

  async getAll() {
    return this.prisma.device.findMany({
      include: { waterBody: true },
    });
  }

  async getById(id: string) {
    return this.prisma.device.findUnique({
      where: { id },
      include: { waterBody: true },
    });
  }

  async getByWaterBody(waterBodyId: string) {
    return this.prisma.device.findMany({
      where: { waterBodyId },
    });
  }
}
