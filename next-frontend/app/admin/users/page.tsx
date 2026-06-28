'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { fetchUsers, updateUser, deleteUser } from '@/services/api';
import type { User, Role } from '@/services/api';

const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Администратор',
  RESEARCHER: 'Исследователь',
  CLIENT: 'Клиент',
};

const ROLES: Role[] = ['CLIENT', 'RESEARCHER', 'ADMIN'];

export default function UsersAdminPage() {
  const { user: currentUser, isLoading } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !currentUser) router.push('/login');
    if (!isLoading && currentUser && currentUser.role !== 'ADMIN') router.push('/');
  }, [currentUser, isLoading, router]);

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'ADMIN') return;
    fetchUsers()
      .then(setUsers)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [currentUser]);

  if (isLoading || !currentUser || currentUser.role !== 'ADMIN') return null;

  const handleRoleChange = async (id: string, role: Role) => {
    setUpdatingId(id);
    try {
      const updated = await updateUser(id, { role });
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, role: updated.role } : u)));
    } catch {
      alert('Ошибка при изменении роли');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (id: string, login: string) => {
    if (!confirm(`Удалить пользователя «${login}»? Это действие необратимо.`)) return;
    try {
      await deleteUser(id);
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } catch {
      alert('Ошибка при удалении');
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-gray-800">Пользователи</h1>
        <span className="text-sm text-gray-400">{users.length} пользователей</span>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-gray-400">Загрузка…</p>
        ) : users.length === 0 ? (
          <p className="p-6 text-sm text-gray-400">Нет пользователей</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 text-left">
                <th className="px-4 py-2.5 font-medium text-gray-600">Логин</th>
                <th className="px-4 py-2.5 font-medium text-gray-600">Email</th>
                <th className="px-4 py-2.5 font-medium text-gray-600">Роль</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-gray-50 hover:bg-gray-50 last:border-0">
                  <td className="px-4 py-2.5 font-medium text-gray-800">{u.login}</td>
                  <td className="px-4 py-2.5 text-gray-500">{u.email}</td>
                  <td className="px-4 py-2.5">
                    {u.id === currentUser.id ? (
                      <span className="text-xs bg-blue-50 text-blue-600 border border-blue-200 px-2 py-0.5 rounded-full">
                        {ROLE_LABELS[u.role]}
                      </span>
                    ) : (
                      <select
                        value={u.role}
                        disabled={updatingId === u.id}
                        onChange={(e) => handleRoleChange(u.id, e.target.value as Role)}
                        className="border border-gray-300 rounded-md px-2 py-1 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS[r]}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {u.id !== currentUser.id && (
                      <button
                        onClick={() => handleDelete(u.id, u.login)}
                        className="text-xs text-red-500 hover:underline"
                      >
                        Удалить
                      </button>
                    )}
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
