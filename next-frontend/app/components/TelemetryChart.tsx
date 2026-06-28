'use client';

import { useMemo, useState } from 'react';
import type { BiosensorTelemetry } from '@/services/api';

type MetricKey =
  | 'rctBaselineOhm'
  | 'rctMeasuredOhm'
  | 'deltaRctPercent'
  | 'concentrationCfuMl'
  | 'lodCfuMl';

type Period = 'minute' | 'day' | 'month' | 'year';

const METRICS: Array<{ key: MetricKey; label: string; unit: string }> = [
  { key: 'rctBaselineOhm', label: 'Rct baseline', unit: 'Ω' },
  { key: 'rctMeasuredOhm', label: 'Rct measured', unit: 'Ω' },
  { key: 'deltaRctPercent', label: 'ΔRct', unit: '%' },
  { key: 'concentrationCfuMl', label: 'Концентрация', unit: 'CFU/ml' },
  { key: 'lodCfuMl', label: 'LOD', unit: 'CFU/ml' },
];

const PERIODS: Array<{ key: Period; label: string }> = [
  { key: 'minute', label: 'По минутам' },
  { key: 'day', label: 'По дням' },
  { key: 'month', label: 'По месяцам' },
  { key: 'year', label: 'По годам' },
];

function bucketKey(date: Date, period: Period) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');

  if (period === 'minute') return `${year}-${month}-${day}T${hour}:${minute}`;
  if (period === 'year') return String(year);
  if (period === 'month') return `${year}-${month}`;
  return `${year}-${month}-${day}`;
}

function bucketLabel(key: string, period: Period) {
  if (period === 'minute') return key.split('T')[1];
  if (period === 'year') return key;
  const [year, month, day] = key.split('-').map(Number);
  if (period === 'month') {
    return new Date(year, month - 1).toLocaleDateString('ru-RU', {
      month: 'short',
      year: 'numeric',
    });
  }
  return new Date(year, month - 1, day).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
  });
}

function localDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function TelemetryChart({ rows }: { rows: BiosensorTelemetry[] }) {
  const [metric, setMetric] = useState<MetricKey>('concentrationCfuMl');
  const [period, setPeriod] = useState<Period>('day');
  const [selectedDate, setSelectedDate] = useState('');

  const effectiveDate =
    selectedDate ||
    (rows.length > 0 ? localDateKey(new Date(rows[0].measuredAt)) : localDateKey(new Date()));

  const points = useMemo(() => {
    const buckets = new Map<string, { sum: number; count: number }>();

    for (const row of rows) {
      const value = row[metric];
      if (value == null) continue;
      const measuredAt = new Date(row.measuredAt);
      if (period === 'minute' && localDateKey(measuredAt) !== effectiveDate) {
        continue;
      }
      const key = bucketKey(measuredAt, period);
      const bucket = buckets.get(key) ?? { sum: 0, count: 0 };
      bucket.sum += value;
      bucket.count += 1;
      buckets.set(key, bucket);
    }

    return [...buckets.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, value]) => ({
        key,
        label: bucketLabel(key, period),
        value: value.sum / value.count,
        count: value.count,
      }));
  }, [rows, metric, period, effectiveDate]);

  const selectedMetric = METRICS.find((item) => item.key === metric)!;
  const width = 900;
  const height = 280;
  const padding = { top: 24, right: 28, bottom: 52, left: 76 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const values = points.map((point) => point.value);
  const minValue = values.length ? Math.min(...values) : 0;
  const maxValue = values.length ? Math.max(...values) : 1;
  const spread = maxValue - minValue || Math.max(Math.abs(maxValue) * 0.1, 1);
  const yMin = Math.max(0, minValue - spread * 0.12);
  const yMax = maxValue + spread * 0.12;

  const coordinates = points.map((point, index) => ({
    ...point,
    x:
      padding.left +
      (points.length === 1 ? plotWidth / 2 : (index / (points.length - 1)) * plotWidth),
    y:
      padding.top +
      plotHeight -
      ((point.value - yMin) / (yMax - yMin || 1)) * plotHeight,
  }));

  const line = coordinates.map((point) => `${point.x},${point.y}`).join(' ');
  const yTicks = Array.from({ length: 5 }, (_, index) => {
    const ratio = index / 4;
    return {
      y: padding.top + ratio * plotHeight,
      value: yMax - ratio * (yMax - yMin),
    };
  });

  return (
    <div className="border-t border-gray-200 bg-white p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-gray-800">
          График сохранённых показаний
        </h3>
        <div className="flex flex-wrap gap-2">
          <select
            value={metric}
            onChange={(event) => setMetric(event.target.value as MetricKey)}
            className="rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            {METRICS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
          <div className="flex overflow-hidden rounded-md border border-green-200">
            {PERIODS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setPeriod(item.key)}
                className={`px-3 py-1.5 text-xs transition-colors ${
                  period === item.key
                    ? 'bg-green-700 text-white'
                    : 'bg-white text-green-800 hover:bg-green-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          {period === 'minute' && (
            <input
              type="date"
              value={effectiveDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              className="rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500"
              aria-label="День для поминутного графика"
            />
          )}
        </div>
      </div>

      {points.length === 0 ? (
        <div className="flex h-56 items-center justify-center rounded-lg bg-gray-50 text-sm text-gray-400">
          Сохранённых данных для графика пока нет
        </div>
      ) : (
        <div className="overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="min-w-[700px] w-full"
            role="img"
            aria-label={`Изменение показателя ${selectedMetric.label}`}
          >
            {yTicks.map((tick) => (
              <g key={tick.y}>
                <line
                  x1={padding.left}
                  x2={width - padding.right}
                  y1={tick.y}
                  y2={tick.y}
                  stroke="#e5e7eb"
                />
                <text
                  x={padding.left - 10}
                  y={tick.y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#6b7280"
                >
                  {tick.value.toLocaleString('ru-RU', {
                    maximumFractionDigits: 1,
                  })}
                </text>
              </g>
            ))}

            {coordinates.length > 1 && (
              <polyline
                points={line}
                fill="none"
                stroke="#25834b"
                strokeWidth="3"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}

            {coordinates.map((point, index) => {
              const showLabel =
                coordinates.length <= 10 ||
                index % Math.ceil(coordinates.length / 8) === 0 ||
                index === coordinates.length - 1;
              return (
                <g key={point.key}>
                  <circle cx={point.x} cy={point.y} r="5" fill="#f4c84b" stroke="#176237" strokeWidth="2">
                    <title>
                      {point.label}: {point.value.toLocaleString('ru-RU', { maximumFractionDigits: 2 })}{' '}
                      {selectedMetric.unit}; измерений: {point.count}
                    </title>
                  </circle>
                  {showLabel && (
                    <text
                      x={point.x}
                      y={height - 24}
                      textAnchor="middle"
                      fontSize="11"
                      fill="#6b7280"
                    >
                      {point.label}
                    </text>
                  )}
                </g>
              );
            })}

            <text
              x="16"
              y={height / 2}
              transform={`rotate(-90 16 ${height / 2})`}
              textAnchor="middle"
              fontSize="11"
              fill="#4b5563"
            >
              {selectedMetric.label} ({selectedMetric.unit})
            </text>
          </svg>
        </div>
      )}
      <p className="mt-2 text-xs text-gray-400">
        На графике показано среднее значение сохранённых измерений за период.
      </p>
    </div>
  );
}
