import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/contexts/AuthContext';
import { Navbar } from '@/app/components/Navbar';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Biosensor Stream',
  description: 'Система мониторинга качества воды',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ru"
      className={`${geistSans.variable} ${geistMono.variable} antialiased`}
    >
      <body
        className="text-gray-900"
        style={{ display: 'grid', gridTemplateRows: 'auto 1fr', height: '100dvh' }}
      >
        <AuthProvider>
          <Navbar />
          <div
            style={{
              overflowX: 'hidden',
              overflowY: 'auto',
              minHeight: 0,
            }}
          >
            {children}
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
