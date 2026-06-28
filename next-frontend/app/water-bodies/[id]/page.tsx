'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { fetchWaterBody, fetchDevicesByWaterBody } from '@/services/api';
import type { WaterBody, Device } from '@/services/api';
import { TelemetryPanel } from '@/app/components/TelemetryPanel';

export default function WaterBodyPage() {
  const { id } = useParams<{ id: string }>();
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const [waterBody, setWaterBody] = useState<WaterBody | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!id || !user) return;

    Promise.all([fetchWaterBody(id), fetchDevicesByWaterBody(id)])
      .then(([wb, devs]) => {
        setWaterBody(wb);
        setDevices(devs);
      })
      .catch(() => setError('Не удалось загрузить данные водоёма'))
      .finally(() => setLoading(false));
  }, [id, user]);

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400 text-sm">
        Загрузка…
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-8">
        <p className="text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm">
          {error}
        </p>
        <Link href="/" className="mt-4 inline-block text-sm text-blue-600 hover:underline">
          ← Вернуться на главную
        </Link>
      </div>
    );
  }

  if (!waterBody) return null;

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      {/* Breadcrumb */}
      <nav className="mb-6">
        <Link href="/" className="text-sm text-blue-600 hover:underline">
          ← Все водоёмы
        </Link>
      </nav>

      {/* Water body info */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900">{waterBody.name}</h1>

        <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-gray-500">
          {waterBody.location && (
            <span>📍 {waterBody.location}</span>
          )}
          {waterBody.lat != null && waterBody.lng != null && (
            <span className="font-mono text-xs">
              {waterBody.lat.toFixed(5)}, {waterBody.lng.toFixed(5)}
            </span>
          )}
          <span>{devices.length} устройств</span>
        </div>

        {waterBody.description && (
          <p className="mt-3 text-gray-600 text-sm leading-relaxed max-w-2xl">
            {waterBody.description}
          </p>
        )}
      </div>

      {/* Telemetry */}
      <div>
        <h2 className="text-lg font-semibold text-gray-800 mb-4">
          Телеметрия
        </h2>
        <TelemetryPanel devices={devices} />
      </div>
    </div>
  );
}
