'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useAuth } from '@/contexts/AuthContext';
import { fetchWaterBodies } from '@/services/api';
import type { WaterBody } from '@/services/api';

const Map = dynamic(() => import('@/app/components/Map').then((m) => m.Map), {
  ssr: false,
  loading: () => (
    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f3f4f6', color: '#9ca3af', fontSize: 14 }}>
      Загрузка карты…
    </div>
  ),
});

export default function HomePage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [waterBodies, setWaterBodies] = useState<WaterBody[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [selectedId, setSelectedId] = useState<string>('');

  useEffect(() => {
    if (!isLoading && !user) router.push('/login');
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user) return;
    fetchWaterBodies()
      .then(setWaterBodies)
      .catch(() => {})
      .finally(() => setLoadingData(false));
  }, [user]);

  if (isLoading || !user) return null;

  const selectedWaterBody = waterBodies.find((wb) => wb.id === selectedId) ?? null;

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%', overflow: 'hidden' }}>
      {/* Sidebar */}
      <aside className="w-72 shrink-0 border-r border-gray-200 bg-white flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
            Водоёмы
            {!loadingData && (
              <span className="ml-2 text-gray-400 font-normal normal-case">
                {waterBodies.length}
              </span>
            )}
          </h2>

          {/* Dropdown */}
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            disabled={loadingData || waterBodies.length === 0}
            className="w-full text-sm border border-gray-300 rounded-md px-2 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:text-gray-400 disabled:bg-gray-50"
          >
            <option value="">
              {loadingData ? 'Загрузка…' : waterBodies.length === 0 ? 'Нет водоёмов' : 'Выберите водоём…'}
            </option>
            {waterBodies.map((wb) => (
              <option key={wb.id} value={wb.id}>
                {wb.name}{wb.location ? ` — ${wb.location}` : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Selected water body info */}
        <div className="flex-1 overflow-y-auto">
          {selectedWaterBody ? (
            <div className="px-4 py-3">
              <Link
                href={`/water-bodies/${selectedWaterBody.id}`}
                className="block text-sm font-semibold text-blue-600 hover:underline mb-1"
              >
                {selectedWaterBody.name}
              </Link>
              {selectedWaterBody.location && (
                <p className="text-xs text-gray-500 mb-2">{selectedWaterBody.location}</p>
              )}
              {selectedWaterBody.devices != null && (
                <p className="text-xs text-gray-400">{selectedWaterBody.devices.length} устройств</p>
              )}
              {selectedWaterBody.lat != null && selectedWaterBody.lng != null ? (
                <p className="text-xs text-blue-400 mt-1">📍 координаты на карте</p>
              ) : (
                <p className="text-xs text-gray-300 mt-1">Координаты не заданы</p>
              )}
            </div>
          ) : (
            <div className="px-4 py-6 text-sm text-gray-400">
              {waterBodies.length === 0 && !loadingData
                ? 'Нет водоёмов'
                : 'Выберите водоём из списка'}
            </div>
          )}
        </div>
      </aside>

      {/* Map area with padding */}
      <main style={{ flex: 1, padding: 16, minWidth: 0, minHeight: 0, background: '#f9fafb' }}>
        <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 12, overflow: 'hidden', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
          <Map waterBodies={waterBodies} focusedId={selectedId || null} />
        </div>
      </main>
    </div>
  );
}
