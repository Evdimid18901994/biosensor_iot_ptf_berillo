import { Module } from '@nestjs/common';
import { TelemetryService } from './telemetry.service';
import { TelemetryController } from './telemetry.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { TelemetryGateway } from './telemetry.gateway';
import { TelemetryConsumerService } from './telemetry-consumer.service';

@Module({
  imports: [PrismaModule],
  providers: [TelemetryService, TelemetryGateway, TelemetryConsumerService], // ← добавлено
  controllers: [TelemetryController],
  exports: [TelemetryService, TelemetryGateway, TelemetryConsumerService],
})
export class TelemetryModule {}