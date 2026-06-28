'use client';

import { useEffect, useState } from 'react';
import type { BiosensorTelemetry, Device } from '@/services/api';
import { fetchTelemetryByDevice, recordTelemetry } from '@/services/api';
import { useTelemetrySocket } from '@/hooks/useTelemetrySocket';
import { useAuth } from '@/contexts/AuthContext';
import { TelemetryChart } from '@/app/components/TelemetryChart';

interface TelemetryPanelProps {
  devices: Device[];
}

const METRICS = [
  { key: 'rctBaselineOhm' as const, label: 'Rct baseline', unit: 'Ω', digits: 0 },
  { key: 'rctMeasuredOhm' as const, label: 'Rct measured', unit: 'Ω', digits: 0 },
  { key: 'deltaRctPercent' as const, label: 'ΔRct', unit: '%', digits: 2 },
  { key: 'concentrationCfuMl' as const, label: 'Концентрация', unit: 'CFU/ml', digits: 0 },
  { key: 'lodCfuMl' as const, label: 'LOD', unit: 'CFU/ml', digits: 0 },
];

function MetricValue({
  value,
  unit,
  digits,
}: {
  value: number | undefined;
  unit: string;
  digits: number;
}) {
  if (value == null) return <span className="text-gray-300">—</span>;
  return (
    <span className="font-mono text-gray-900">
      {value.toLocaleString('ru-RU', {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      })}
      {unit && <span className="text-gray-400 text-xs ml-0.5">{unit}</span>}
    </span>
  );
}

export function TelemetryPanel({ devices }: TelemetryPanelProps) {
  const { user } = useAuth();
  const [history, setHistory] = useState<Record<string, BiosensorTelemetry[]>>({});
  const [savingDeviceId, setSavingDeviceId] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<Record<string, string>>({});
  const deviceIds = devices.map((d) => d.id);
  const liveData = useTelemetrySocket(deviceIds);
  const canRecord = user?.role === 'ADMIN' || user?.role === 'RESEARCHER';

  useEffect(() => {
    devices.forEach(async (device) => {
      try {
        const rows = await fetchTelemetryByDevice(device.id);
        setHistory((prev) => ({ ...prev, [device.id]: rows }));
      } catch {
        // ignore per-device failures
      }
    });
  }, [devices]);

  const handleRecord = async (reading: BiosensorTelemetry) => {
    setSavingDeviceId(reading.deviceId);
    setSaveMessage((current) => ({ ...current, [reading.deviceId]: '' }));

    try {
      const saved = await recordTelemetry(reading);
      setHistory((current) => ({
        ...current,
        [reading.deviceId]: [
          saved,
          ...(current[reading.deviceId] ?? []),
        ],
      }));
      setSaveMessage((current) => ({
        ...current,
        [reading.deviceId]: 'Показание записано',
      }));
    } catch {
      setSaveMessage((current) => ({
        ...current,
        [reading.deviceId]: 'Не удалось записать',
      }));
    } finally {
      setSavingDeviceId(null);
    }
  };

  if (devices.length === 0) {
    return <p className="text-gray-400 text-sm">Нет привязанных устройств</p>;
  }

  return (
    <div className="space-y-6">
      {devices.map((device) => {
        const live = liveData[device.id];
        const hist = history[device.id] ?? [];
        const latest = live ?? hist[0];

        return (
          <section
            key={device.id}
            className="border border-gray-200 rounded-xl overflow-hidden"
          >
            {/* The device name is the pathogen targeted by this Single Target MIP. */}
            <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-200">
              <div>
                <span className="font-medium text-gray-800">
                  {device.name ?? device.id}
                </span>
                {device.name && (
                  <span className="ml-2 text-xs text-gray-400 font-mono">{device.id}</span>
                )}
              </div>
              <div className="flex items-center gap-3">
                {saveMessage[device.id] && (
                  <span className="text-xs text-green-700">
                    {saveMessage[device.id]}
                  </span>
                )}
                {live ? (
                  <span className="flex items-center gap-1.5 text-xs text-green-600 font-medium">
                    <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                    Live
                  </span>
                ) : (
                  <span className="text-xs text-gray-400">Ожидание данных…</span>
                )}
                {canRecord && (
                  <button
                    type="button"
                    disabled={!live || savingDeviceId === device.id}
                    onClick={() => live && void handleRecord(live)}
                    className="rounded-md bg-green-700 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {savingDeviceId === device.id ? 'Запись…' : 'Записать'}
                  </button>
                )}
              </div>
            </div>

            {/* Latest reading */}
            {latest && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-px bg-gray-100">
                {METRICS.map(({ key, label, unit, digits }) => (
                  <div key={key} className="bg-white px-4 py-3">
                    <div className="text-xs text-gray-500 mb-1">{label}</div>
                    <div className="text-sm">
                      <MetricValue value={latest[key]} unit={unit} digits={digits} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* History table */}
            {hist.length > 0 && (
              <div className="max-h-96 overflow-auto border-t border-gray-100">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="text-left px-4 py-2 text-gray-500 font-medium">Время</th>
                      {METRICS.map(({ label, unit }) => (
                        <th key={label} className="text-right px-4 py-2 text-gray-500 font-medium whitespace-nowrap">
                          {label}{unit ? ` (${unit})` : ''}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {hist.map((row, i) => (
                      <tr
                        key={row.id}
                        className={`border-b border-gray-100 ${i === 0 && live ? 'bg-green-50' : ''}`}
                      >
                        <td className="px-4 py-2 text-gray-600 whitespace-nowrap font-mono">
                          {new Date(row.measuredAt).toLocaleString('ru-RU', {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                            day: '2-digit',
                            month: '2-digit',
                          })}
                        </td>
                        {METRICS.map(({ key, unit, digits }) => (
                          <td key={key} className="px-4 py-2 text-right">
                            <MetricValue value={row[key]} unit={unit} digits={digits} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <TelemetryChart rows={hist} />

            {hist.length === 0 && !latest && (
              <div className="px-4 py-6 text-center text-gray-400 text-sm">
                Нет исторических данных
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
