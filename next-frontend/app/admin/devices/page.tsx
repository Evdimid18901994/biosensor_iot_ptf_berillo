'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { fetchDevices, fetchWaterBodies, createDevice, updateDevice } from '@/services/api';
import type { Device, WaterBody } from '@/services/api';

interface DeviceForm {
  id: string;
  name: string;
  description: string;
  waterBodyId: string;
}

const EMPTY: DeviceForm = { id: '', name: '', description: '', waterBodyId: '' };

const SIMULATOR_BIOSENSORS = [
  { id: 'mip-salmonella', name: 'Salmonella spp.' },
  { id: 'mip-e-coli', name: 'Escherichia coli' },
  { id: 'mip-listeria', name: 'Listeria monocytogenes' },
  { id: 'mip-staphylococcus', name: 'Staphylococcus aureus' },
  { id: 'mip-campylobacter', name: 'Campylobacter jejuni' },
  { id: 'mip-vibrio', name: 'Vibrio cholerae' },
];

export default function DevicesAdminPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [devices, setDevices] = useState<Device[]>([]);
  const [waterBodies, setWaterBodies] = useState<WaterBody[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<DeviceForm>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [addingAll, setAddingAll] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) router.push('/login');
    if (!isLoading && user && user.role === 'CLIENT') router.push('/');
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user || user.role === 'CLIENT') return;
    Promise.all([fetchDevices(), fetchWaterBodies()])
      .then(([devs, wbs]) => {
        setDevices(devs);
        setWaterBodies(wbs);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  if (isLoading || !user || user.role === 'CLIENT') return null;

  const existingIds = new Set(devices.map((d) => d.id));
  const missingSimulatorBiosensors = SIMULATOR_BIOSENSORS.filter(
    ({ id }) => !existingIds.has(id),
  );

  const openCreate = () => {
    setForm(EMPTY);
    setEditId(null);
    setFormError('');
    setShowForm(true);
  };

  const openEdit = (device: Device) => {
    setForm({
      id: device.id,
      name: device.name ?? '',
      description: device.description ?? '',
      waterBodyId: device.waterBodyId ?? '',
    });
    setEditId(device.id);
    setFormError('');
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!editId && !form.id.trim()) { setFormError('ID биосенсора обязателен'); return; }
    if (!form.name.trim()) { setFormError('Укажите целевой патоген'); return; }
    if (!editId && existingIds.has(form.id.trim())) {
      setFormError('Биосенсор с таким ID уже существует. Используйте кнопку «Изменить» в таблице.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const dto = {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        waterBodyId: form.waterBodyId || null,
      };
      if (editId) {
        const updated = await updateDevice(editId, dto);
        setDevices((prev) => prev.map((d) => (d.id === editId ? { ...d, ...updated } : d)));
      } else {
        const created = await createDevice({ id: form.id.trim(), ...dto });
        setDevices((prev) => [...prev, created]);
      }
      setShowForm(false);
    } catch {
      setFormError('Ошибка при сохранении');
    } finally {
      setSaving(false);
    }
  };

  const handleAddAllSimulator = async () => {
    if (missingSimulatorBiosensors.length === 0) return;
    setAddingAll(true);
    try {
      const created = await Promise.all(
        missingSimulatorBiosensors.map(({ id, name }) =>
          createDevice({
            id,
            name,
            description: 'Single Target MIP biosensor',
          }),
        ),
      );
      setDevices((prev) => [...prev, ...created]);
    } catch {
      alert('Ошибка при добавлении устройств');
    } finally {
      setAddingAll(false);
    }
  };

  const wbName = (id?: string) =>
    id ? (waterBodies.find((wb) => wb.id === id)?.name ?? id) : '—';

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-gray-800">Устройства</h1>
        <div className="flex gap-2">
          {missingSimulatorBiosensors.length > 0 && (
            <button
              onClick={handleAddAllSimulator}
              disabled={addingAll}
              className="text-sm border border-blue-300 text-blue-600 px-4 py-1.5 rounded-md hover:bg-blue-50 disabled:opacity-50 transition-colors"
            >
              {addingAll ? 'Добавление…' : `+ Биосенсоры (${missingSimulatorBiosensors.length})`}
            </button>
          )}
          <button
            onClick={openCreate}
            className="text-sm bg-blue-600 text-white px-4 py-1.5 rounded-md hover:bg-blue-700 transition-colors"
          >
            + Добавить
          </button>
        </div>
      </div>

      {showForm && (
        <div className="mb-6 bg-white border border-gray-200 rounded-lg p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">
            {editId ? 'Редактировать устройство' : 'Новое устройство'}
          </h2>
          <div className="grid grid-cols-2 gap-4">
            {!editId && (
              <div className="col-span-2">
                <label className="block text-xs text-gray-500 mb-1">ID устройства *</label>
                <input
                  className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={form.id}
                  onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))}
                  placeholder="mip-salmonella"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Должен совпадать с device_id из MQTT-топика
                </p>
              </div>
            )}
            {editId && (
              <div className="col-span-2">
                <label className="block text-xs text-gray-500 mb-1">ID устройства</label>
                <div className="px-3 py-1.5 text-sm font-mono text-gray-400 bg-gray-50 border border-gray-200 rounded-md">
                  {editId}
                </div>
              </div>
            )}
            <div>
              <label className="block text-xs text-gray-500 mb-1">Целевой патоген *</label>
              <input
                className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Salmonella spp."
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Водоём</label>
              <select
                className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={form.waterBodyId}
                onChange={(e) => setForm((f) => ({ ...f, waterBodyId: e.target.value }))}
              >
                <option value="">Не назначен</option>
                {waterBodies.map((wb) => (
                  <option key={wb.id} value={wb.id}>
                    {wb.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs text-gray-500 mb-1">Описание</label>
              <textarea
                className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                rows={2}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Описание устройства"
              />
            </div>
          </div>
          {formError && <p className="mt-2 text-xs text-red-500">{formError}</p>}
          <div className="flex gap-2 mt-4">
            <button
              onClick={handleSave}
              disabled={saving}
              className="text-sm bg-blue-600 text-white px-4 py-1.5 rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {saving ? 'Сохранение…' : 'Сохранить'}
            </button>
            <button
              onClick={() => setShowForm(false)}
              className="text-sm border border-gray-300 text-gray-600 px-4 py-1.5 rounded-md hover:bg-gray-50 transition-colors"
            >
              Отмена
            </button>
          </div>
        </div>
      )}

      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-gray-400">Загрузка…</p>
        ) : devices.length === 0 ? (
          <p className="p-6 text-sm text-gray-400">Нет устройств</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-left">
                <th className="px-4 py-2.5 font-medium text-gray-600">ID</th>
                <th className="px-4 py-2.5 font-medium text-gray-600">Название</th>
                <th className="px-4 py-2.5 font-medium text-gray-600">Описание</th>
                <th className="px-4 py-2.5 font-medium text-gray-600">Водоём</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {devices.map((device) => (
                <tr key={device.id} className="border-b border-gray-50 hover:bg-gray-50 last:border-0">
                  <td className="px-4 py-2.5 font-mono text-xs text-gray-500">{device.id}</td>
                  <td className="px-4 py-2.5 text-gray-800">{device.name ?? '—'}</td>
                  <td className="px-4 py-2.5 text-gray-500 max-w-[200px] truncate">
                    {device.description ?? '—'}
                  </td>
                  <td className="px-4 py-2.5">
                    {device.waterBodyId ? (
                      <span className="text-blue-600">{wbName(device.waterBodyId)}</span>
                    ) : (
                      <span className="text-gray-300 text-xs">Не назначен</span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      onClick={() => openEdit(device)}
                      className="text-xs text-blue-600 hover:underline"
                    >
                      Изменить
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
