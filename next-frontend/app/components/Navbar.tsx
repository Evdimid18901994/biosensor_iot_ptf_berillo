'use client';

import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';

const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Администратор',
  RESEARCHER: 'Исследователь',
  CLIENT: 'Клиент',
};

export function Navbar() {
  const { user, logout } = useAuth();

  const isResearcher = user?.role === 'RESEARCHER' || user?.role === 'ADMIN';
  const isAdmin = user?.role === 'ADMIN';

  return (
    <header className="eco-header px-6 py-3 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-6">
        <Link href="/" className="flex items-center gap-2 text-base font-bold text-green-800 hover:text-green-900">
          <span className="eco-logo-mark" aria-hidden="true">●</span>
          Biosensor Stream
        </Link>

        {user && isResearcher && (
          <nav className="flex items-center gap-4">
            <Link
              href="/admin/water-bodies"
              className="text-sm text-green-900/70 hover:text-green-700 transition-colors"
            >
              Водоёмы
            </Link>
            <Link
              href="/admin/devices"
              className="text-sm text-green-900/70 hover:text-green-700 transition-colors"
            >
              Устройства
            </Link>
            {isAdmin && (
              <Link
                href="/admin/users"
                className="text-sm text-green-900/70 hover:text-green-700 transition-colors"
              >
                Пользователи
              </Link>
            )}
          </nav>
        )}
      </div>

      {user && (
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-700">{user.login}</span>
          <span className="text-xs bg-yellow-100 text-green-800 border border-yellow-300 px-2 py-0.5 rounded-full">
            {ROLE_LABELS[user.role] ?? user.role}
          </span>
          <button
            className="text-sm text-red-500 hover:text-red-700 transition-colors"
            onClick={() => void logout()}
          >
            Выйти
          </button>
        </div>
      )}
    </header>
  );
}
