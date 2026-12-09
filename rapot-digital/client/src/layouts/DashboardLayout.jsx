import { Outlet } from 'react-router-dom';
import { Bell, CalendarDays } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { today } from '../utils/format';

export default function DashboardLayout({ user }) {
  function logout() {
    localStorage.removeItem('rapot_token');
    localStorage.removeItem('rapot_user');
    window.location.href = '/login';
  }

  const displayName = user?.name?.trim() || user?.username?.trim() || 'Guru';
  const firstName = displayName.split(/\s+/)[0];

  return (
    <div className="min-h-screen bg-slate-100 md:flex">
      <Sidebar user={user} onLogout={logout} />
      <main className="min-w-0 flex-1">
        <header className="flex flex-col justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4 shadow-sm sm:flex-row sm:items-center sm:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-brand-700">Sistem Penilaian Siswa</p>
            <h1 className="mt-1 text-xl font-bold text-slate-900">Selamat datang, {firstName}!</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-slate-500"><CalendarDays size={17} />{today()}</div>
            <span className="rounded-full bg-brand-50 p-2 text-brand-700 ring-1 ring-brand-100"><Bell size={18} /></span>
          </div>
        </header>
        <div className="mx-auto w-full max-w-7xl p-4 sm:p-8"><Outlet /></div>
        <footer className="px-8 pb-6 text-xs text-slate-400">© 2026 Rapot Digital • SMK Bagimu Negeriku</footer>
      </main>
    </div>
  );
}
