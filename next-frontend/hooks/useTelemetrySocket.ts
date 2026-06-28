'use client';

import { useEffect, useRef, useState } from 'react';
import type { BiosensorTelemetry } from '@/services/api';

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

export function useTelemetrySocket(deviceIds: string[]) {
  const [latestByDevice, setLatestByDevice] = useState<Record<string, BiosensorTelemetry>>({});
  // Keep a ref so the listener closure always sees the latest deviceIds without reconnecting
  const deviceIdsRef = useRef<string[]>(deviceIds);
  deviceIdsRef.current = deviceIds;

  useEffect(() => {
    let socket: ReturnType<typeof import('socket.io-client')['io']>;

    import('socket.io-client').then(({ io }) => {
      socket = io(SOCKET_URL, { transports: ['websocket'] });

      socket.on('telemetry', (data: BiosensorTelemetry) => {
        if (deviceIdsRef.current.includes(data.deviceId)) {
          setLatestByDevice((prev) => ({ ...prev, [data.deviceId]: data }));
        }
      });
    });

    return () => {
      socket?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return latestByDevice;
}
