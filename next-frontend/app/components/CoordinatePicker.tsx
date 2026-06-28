'use client';

import { useEffect, useRef, useState } from 'react';

interface CoordinatePickerProps {
  lat?: number;
  lng?: number;
  onChange: (coordinates: { lat: number; lng: number }) => void;
}

const MAX_BOUNDS: [[number, number], [number, number]] = [
  [64.9, 51.5],
  [72.6, 56.0],
];

const OSM_STYLE = {
  version: 8 as const,
  sources: {
    osm: {
      type: 'raster' as const,
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    },
  },
  layers: [{ id: 'osm', type: 'raster' as const, source: 'osm' }],
};

export function CoordinatePicker({
  lat,
  lng,
  onChange,
}: CoordinatePickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<unknown>(null);
  const markerRef = useRef<unknown>(null);
  const onChangeRef = useRef(onChange);
  const [ready, setReady] = useState(false);

  onChangeRef.current = onChange;

  useEffect(() => {
    if (!containerRef.current) return;
    let destroyed = false;

    (async () => {
      const maplibregl = (await import('maplibre-gl')).default;
      if (destroyed || !containerRef.current) return;

      const map = new maplibregl.Map({
        container: containerRef.current,
        style: OSM_STYLE,
        center: [69.3, 54.0],
        zoom: 6,
        maxBounds: MAX_BOUNDS,
        minZoom: 5,
        maxZoom: 16,
        renderWorldCopies: false,
      });

      map.addControl(
        new maplibregl.NavigationControl({ showCompass: false, showZoom: true }),
        'top-right',
      );

      map.on('click', (event) => {
        onChangeRef.current({
          lat: Number(event.lngLat.lat.toFixed(6)),
          lng: Number(event.lngLat.lng.toFixed(6)),
        });
      });

      mapRef.current = map;
      setReady(true);

      const resizeObserver = new ResizeObserver(() => map.resize());
      resizeObserver.observe(containerRef.current);

      requestAnimationFrame(() => {
        map.resize();
        requestAnimationFrame(() => map.resize());
      });

      map.once('style.load', () => {
        if (destroyed) return;
        map.resize();
      });

      map.once('remove', () => resizeObserver.disconnect());
    })();

    return () => {
      destroyed = true;
      if (mapRef.current) {
        (mapRef.current as { remove: () => void }).remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!ready || !mapRef.current) return;

    (async () => {
      const maplibregl = (await import('maplibre-gl')).default;
      const map = mapRef.current as InstanceType<typeof maplibregl.Map>;
      const marker = markerRef.current as InstanceType<
        typeof maplibregl.Marker
      > | null;

      if (lat == null || lng == null) {
        marker?.remove();
        markerRef.current = null;
        return;
      }

      if (marker) {
        marker.setLngLat([lng, lat]);
      } else {
        markerRef.current = new maplibregl.Marker({ color: '#25834b' })
          .setLngLat([lng, lat])
          .addTo(map);
      }
    })();
  }, [lat, lng, ready]);

  return (
    <div className="col-span-2">
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-xs font-medium text-gray-600">
          Выберите место на карте
        </label>
        <span className="text-xs text-gray-400">
          Нажмите на карту, чтобы установить координаты
        </span>
      </div>
      <div className="relative h-80 overflow-hidden rounded-lg border border-green-200 bg-green-50">
        <div
          ref={containerRef}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
          }}
        />
        {!ready && (
          <div className="pointer-events-none absolute left-3 top-3 z-10 rounded-md bg-white/90 px-3 py-1.5 text-xs text-green-700 shadow">
            Загрузка карты…
          </div>
        )}
      </div>
    </div>
  );
}
