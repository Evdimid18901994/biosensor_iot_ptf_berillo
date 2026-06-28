'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import {
  fetchWaterBodies,
  createWaterBody,
  updateWaterBody,
  deleteWaterBody,
} from '@/services/api';
import type { WaterBody } from '@/services/api';
import { CoordinatePicker } from '@/app/components/CoordinatePicker';

interface WbForm {
  name: string;
  description: string;
  location: string;
  lat: string;
  lng: string;
}

const EMPTY: WbForm = { name: '', description: '', location: '', lat: '', lng: '' };

export default function WaterBodiesAdminPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [waterBodies, setWaterBodies] = useState<WaterBody[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<WbForm>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!isLoading && !user) router.push('/login');
    if (!isLoading && user && user.role === 'CLIENT') router.push('/');
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user || user.role === 'CLIENT') return;
    fetchWaterBodies()
      .then(setWaterBodies)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  if (isLoading || !user || user.role === 'CLIENT') return null;

  const openCreate = () => {
    setForm(EMPTY);
    setEditId(null);
    setFormError('');
    setShowForm(true);
  };

  const openEdit = (wb: WaterBody) => {
    setForm({
      name: wb.name,
      description: wb.description ?? '',
      location: wb.location ?? '',
      lat: wb.lat != null ? String(wb.lat) : '',
      lng: wb.lng != null ? String(wb.lng) : '',
    });
    setEditId(wb.id);
    setFormError('');
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { setFormError('Название обязательно'); return; }
    setSaving(true);
    setFormError('');
    try {
      const dto = {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        location: form.location.trim() || undefined,
        lat: form.lat ? parseFloat(form.lat) : undefined,
        lng: form.lng ? parseFloat(form.lng) : undefined,
      };
      if (editId) {
        const updated = await updateWaterBody(editId, dto);
        setWaterBodies((prev) => prev.map((wb) => (wb.id === editId ? { ...wb, ...updated } : wb)));
      } else {
        const created = await createWaterBody(dto);
        setWaterBodies((prev) => [...prev, created]);
      }
      setShowForm(false);
    } catch {
      setFormError('Ошибка при сохранении');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Удалить водоём? Это действие необратимо.')) return;
    try {
      await deleteWaterBody(id);
      setWaterBodies((prev) => prev.filter((wb) => wb.id !== id));
    } catch {
      alert('Ошибка при удалении');
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-gray-800">Водоёмы</h1>
        <button
          onClick={openCreate}
          className="text-sm bg-blue-600 text-white px-4 py-1.5 rounded-md hover:bg-blue-700 transition-colors"
        >
          + Добавить
        </button>
      </div>

      {showForm && (
        <div className="mb-6 bg-white border border-gray-200 rounded-lg p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">
            {editId ? 'Редактировать водоём' : 'Новый водоём'}
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs text-gray-500 mb-1">Название *</label>
              <input
                className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Озеро Байкал"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs text-gray-500 mb-1">Описание</label>
              <textarea
                className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                rows={2}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Краткое описание"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Расположение</label>
              <input
                className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                placeholder="Иркутская область"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Широта</label>
                <input
                  type="number"
                  step="any"
                  className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={form.lat}
                  onChange={(e) => setForm((f) => ({ ...f, lat: e.target.value }))}
                  placeholder="53.5"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Долгота</label>
                <input
                  type="number"
                  step="any"
                  className="w-full border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={form.lng}
                  onChange={(e) => setForm((f) => ({ ...f, lng: e.target.value }))}
                  placeholder="108.2"
                />
              </div>
            </div>
            <CoordinatePicker
              lat={form.lat ? Number(form.lat) : undefined}
              lng={form.lng ? Number(form.lng) : undefined}
              onChange={({ lat, lng }) =>
                setForm((current) => ({
                  ...current,
                  lat: String(lat),
                  lng: String(lng),
                }))
              }
            />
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
        ) : waterBodies.length === 0 ? (
          <p className="p-6 text-sm text-gray-400">Нет водоёмов</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-left">
                <th className="px-4 py-2.5 font-medium text-gray-600">Название</th>
                <th className="px-4 py-2.5 font-medium text-gray-600">Расположение</th>
                <th className="px-4 py-2.5 font-medium text-gray-600 text-center">Координаты</th>
                <th className="px-4 py-2.5 font-medium text-gray-600 text-center">Устройств</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {waterBodies.map((wb) => (
                <tr key={wb.id} className="border-b border-gray-50 hover:bg-gray-50 last:border-0">
                  <td className="px-4 py-2.5 font-medium text-gray-800">{wb.name}</td>
                  <td className="px-4 py-2.5 text-gray-500">{wb.location ?? '—'}</td>
                  <td className="px-4 py-2.5 text-center text-gray-400">
                    {wb.lat != null && wb.lng != null
                      ? `${wb.lat.toFixed(3)}, ${wb.lng.toFixed(3)}`
                      : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-center text-gray-500">
                    {wb.devices?.length ?? '—'}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      onClick={() => openEdit(wb)}
                      className="text-xs text-blue-600 hover:underline mr-3"
                    >
                      Изменить
                    </button>
                    <button
                      onClick={() => handleDelete(wb.id)}
                      className="text-xs text-red-500 hover:underline"
                    >
                      Удалить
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
