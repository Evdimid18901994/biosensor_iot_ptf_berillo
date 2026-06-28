import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { TelemetryGateway } from './telemetry.gateway';
import { Consumer, Kafka } from 'kafkajs';

@Injectable()
export class TelemetryConsumerService implements OnModuleDestroy {
  private consumer: Consumer | null = null;

  constructor(private readonly telemetryGateway: TelemetryGateway) {
    this.startConsumer();
  }

  async startConsumer(retries = 10, delayMs = 2000) {
    const broker = process.env.KAFKA_BROKER ?? 'redpanda:9092';
    const kafka = new Kafka({ brokers: [broker] });

    this.consumer = kafka.consumer({ groupId: 'biosensor-telemetry-js' });

    for (let i = 0; i < retries; i++) {
      try {
        await this.consumer.connect();
        await this.consumer.subscribe({ topic: 'biosensor.telemetry.raw', fromBeginning: false });

        await this.consumer.run({
          eachMessage: async ({ message }) => {
            try {
              const data = JSON.parse(message.value!.toString());
              this.telemetryGateway.sendTelemetry(data);
            } catch (e) {
              console.error('Error parsing message', e);
            }
          },
        });

        console.log('Kafka consumer connected');
        return;
      } catch (err) {
        console.log(`Attempt ${i + 1} failed, retrying in ${delayMs}ms:`, (err as Error).message);
        await new Promise(r => setTimeout(r, delayMs));
      }
    }

    console.error('Cannot connect to Kafka broker after multiple retries — telemetry streaming disabled');
  }

  async onModuleDestroy() {
    await this.consumer?.disconnect();
  }
}
