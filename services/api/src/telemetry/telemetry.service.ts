// src/telemetry/telemetry.service.ts
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../generated/prisma/client';
import { CreateBiosensorTelemetryDto } from './dto/create-water-telemetry.dto';

@Injectable()
export class TelemetryService {
  constructor(private readonly prisma: PrismaService) {}

  async getAll() {
    const rows = await this.prisma.biosensorTelemetry.findMany({
      include: { device: true },
      orderBy: { measuredAt: 'desc' },
    });
    return rows.map(TelemetryService.toResponse);
  }

  async getByDevice(deviceId: string) {
    const rows = await this.prisma.biosensorTelemetry.findMany({
      where: { deviceId },
      orderBy: { measuredAt: 'desc' },
    });
    return rows.map(TelemetryService.toResponse);
  }

  async getByWaterBody(waterBodyId: string) {
    const rows = await this.prisma.biosensorTelemetry.findMany({
      where: { device: { waterBodyId } },
      include: { device: true },
      orderBy: { measuredAt: 'desc' },
    });
    return rows.map(TelemetryService.toResponse);
  }

  async record(dto: CreateBiosensorTelemetryDto) {
    const device = await this.prisma.device.findUnique({
      where: { id: dto.deviceId },
      select: { id: true, waterBodyId: true },
    });

    if (!device) {
      throw new NotFoundException('Биосенсор не зарегистрирован');
    }
    if (!device.waterBodyId) {
      throw new BadRequestException('Сначала назначьте биосенсор водоёму');
    }

    const row = await this.prisma.biosensorTelemetry.create({
      data: {
        deviceId: dto.deviceId,
        topic: dto.topic,
        measuredAt: new Date(dto.measuredAt),
        rctBaselineOhm: dto.rctBaselineOhm,
        rctMeasuredOhm: dto.rctMeasuredOhm,
        deltaRctPercent: dto.deltaRctPercent,
        concentrationCfuMl: dto.concentrationCfuMl,
        lodCfuMl: dto.lodCfuMl,
        payload: (dto.payload ?? {}) as Prisma.InputJsonValue,
      },
    });

    return TelemetryService.toResponse(row);
  }

  private static toResponse<T extends { id: bigint }>(row: T) {
    return {
      ...row,
      id: row.id.toString(),
    };
  }
}
