'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { WaterBody } from '@/services/api';

interface MapProps {
  waterBodies: WaterBody[];
  focusedId?: string | null;
}

// Северо-Казахстанская область: рабочая область карты и небольшой запас
// вокруг административных границ для удобной навигации.
const NORTH_KAZAKHSTAN_BOUNDS: [[number, number], [number, number]] = [
  [65.7, 52.0],
  [71.8, 55.5],
];

const NORTH_KAZAKHSTAN_MAX_BOUNDS: [[number, number], [number, number]] = [
  [64.9, 51.5],
  [72.6, 56.0],
];

function isInsideNorthKazakhstan(waterBody: WaterBody) {
  if (waterBody.lat == null || waterBody.lng == null) return false;

  const [[west, south], [east, north]] = NORTH_KAZAKHSTAN_BOUNDS;
  return (
    waterBody.lng >= west &&
    waterBody.lng <= east &&
    waterBody.lat >= south &&
    waterBody.lat <= north
  );
}

const OSM_STYLE = {
  version: 8 as const,
  sources: {
    osm: {
      type: 'raster' as const,
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    },
  },
  layers: [{ id: 'osm', type: 'raster' as const, source: 'osm' }],
};

export function Map({ waterBodies, focusedId }: MapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<unknown>(null);
  const markersRef = useRef<unknown[]>([]);
  const [mapReady, setMapReady] = useState(false);
  const router = useRouter();

  // Initialise MapLibre once
  useEffect(() => {
    if (!containerRef.current) return;
    let destroyed = false;

    (async () => {
      const maplibregl = (await import('maplibre-gl')).default;
      if (destroyed || !containerRef.current) return;

      const map = new maplibregl.Map({
        container: containerRef.current,
        style: OSM_STYLE,
        bounds: NORTH_KAZAKHSTAN_BOUNDS,
        fitBoundsOptions: { padding: 36 },
        maxBounds: NORTH_KAZAKHSTAN_MAX_BOUNDS,
        minZoom: 5.5,
        maxZoom: 15,
        renderWorldCopies: false,
        maxTileCacheSize: 60,
      });

      map.addControl(
        new maplibregl.NavigationControl({
          showCompass: true,
          showZoom: true,
          visualizePitch: true,
        }),
        'top-right',
      );

      mapRef.current = map;
      map.on('load', () => { if (!destroyed) setMapReady(true); });
    })();

    return () => {
      destroyed = true;
      if (mapRef.current) {
        (mapRef.current as { remove: () => void }).remove();
        mapRef.current = null;
        setMapReady(false);
      }
    };
  }, []);

  // Update markers
  useEffect(() => {
    if (!mapReady || !mapRef.current) return;

    (async () => {
      const maplibregl = (await import('maplibre-gl')).default;
      const map = mapRef.current as InstanceType<typeof maplibregl.Map>;

      (markersRef.current as InstanceType<typeof maplibregl.Marker>[]).forEach((m) => m.remove());
      markersRef.current = [];

      waterBodies
        .filter(isInsideNorthKazakhstan)
        .forEach((wb) => {
          const el = document.createElement('div');
          el.className =
            'w-5 h-5 bg-blue-600 rounded-full border-2 border-white shadow-lg cursor-pointer hover:bg-blue-700 transition-colors';
          el.title = wb.name;

          const popup = new maplibregl.Popup({ offset: 20, closeButton: false }).setHTML(
            `<div style="font-family:sans-serif;padding:4px 2px">
              <strong>${wb.name}</strong>
              ${wb.location ? `<br/><span style="color:#6b7280;font-size:12px">${wb.location}</span>` : ''}
              ${wb.devices ? `<br/><span style="color:#9ca3af;font-size:11px">${wb.devices.length} устр.</span>` : ''}
            </div>`,
          );

          const marker = new maplibregl.Marker({ element: el })
            .setLngLat([wb.lng!, wb.lat!])
            .setPopup(popup)
            .addTo(map);

          el.addEventListener('click', (e) => {
            e.stopPropagation();
            router.push(`/water-bodies/${wb.id}`);
          });

          markersRef.current.push(marker);
        });
    })();
  }, [waterBodies, mapReady, router]);

  // Fly to focused water body
  useEffect(() => {
    if (!mapReady || !mapRef.current || !focusedId) return;

    const wb = waterBodies.find((w) => w.id === focusedId);
    if (!wb || !isInsideNorthKazakhstan(wb)) return;

    (async () => {
      const maplibregl = (await import('maplibre-gl')).default;
      const map = mapRef.current as InstanceType<typeof maplibregl.Map>;
      map.flyTo({ center: [wb.lng!, wb.lat!], zoom: 10, duration: 1200 });
    })();
  }, [focusedId, waterBodies, mapReady]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div ref={containerRef} style={{ position: 'absolute', inset: 0 }} />
      {!mapReady && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f3f4f6', color: '#6b7280', fontSize: 14 }}>
          Загрузка карты…
        </div>
      )}
    </div>
  );
}
