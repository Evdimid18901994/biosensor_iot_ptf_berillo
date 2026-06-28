import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';
import { Injectable } from '@nestjs/common';

const wsOrigin = process.env.FRONTEND_URL ?? 'http://localhost:3000';

@Injectable()
@WebSocketGateway({ cors: { origin: wsOrigin, credentials: true } })
export class TelemetryGateway {
  @WebSocketServer()
  server!: Server;

  // Метод для отправки данных всем подписанным клиентам
  sendTelemetry(data: any) {
    this.server.emit('telemetry', data);
  }
}