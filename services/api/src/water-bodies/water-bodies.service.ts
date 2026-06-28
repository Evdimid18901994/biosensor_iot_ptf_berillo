import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWaterBodyDto } from './dto/create-water-body.dto';

@Injectable()
export class WaterBodiesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateWaterBodyDto) {
    return this.prisma.waterBody.create({
      data: {
        name: dto.name,
        description: dto.description,
        location: dto.location,
        lat: dto.lat,
        lng: dto.lng,
      },
    });
  }

  async getAll() {
    return this.prisma.waterBody.findMany({
      include: { devices: true }, // чтобы сразу видеть устройства
    });
  }

  async getById(id: string) {
    return this.prisma.waterBody.findUnique({
      where: { id },
      include: { devices: true },
    });
  }

  async update(id: string, dto: Partial<CreateWaterBodyDto>) {
    return this.prisma.waterBody.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    return this.prisma.waterBody.delete({
      where: { id },
    });
  }
}