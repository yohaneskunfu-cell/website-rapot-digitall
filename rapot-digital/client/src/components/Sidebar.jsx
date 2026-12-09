import { NavLink } from 'react-router-dom';
import { LayoutDashboard, ClipboardList, Users, MessageCircle, LogOut, School, CalendarCheck2 } from 'lucide-react';

export default function Sidebar({ user, onLogout }) {
  const isWali = user?.role === 'WALI_KELAS' || user?.username === 'pak kuri';
  const items = isWali
    ? [{ to: '/', label: 'Dashboard', icon: LayoutDashboard }, { to: '/presensi', label: 'Presensi', icon: CalendarCheck2 }, { to: '/wali-kelas', label: 'Wali Kelas', icon: ClipboardList }, { to: '/sikap', label: 'Sikap & P5', icon: ClipboardList }, { to: '/siswa', label: 'Data Siswa', icon: Users }, { to: '/designation', label: 'Riwayat WhatsApp', icon: MessageCircle }]
    : user?.role === 'ADMIN'
    ? [{ to: '/', label: 'Dashboard', icon: LayoutDashboard }, { to: '/guru', label: 'Data Guru', icon: Users }, { to: '/presensi', label: 'Presensi', icon: CalendarCheck2 }, { to: '/admin-mapel', label: 'Mapel & Wali', icon: ClipboardList }, { to: '/admin', label: 'Pengaturan Admin', icon: ClipboardList }]
    : [{ to: '/', label: 'Dashboard', icon: LayoutDashboard }, { to: '/presensi', label: 'Presensi', icon: CalendarCheck2 }, { to: '/nilai', label: 'Input Nilai', icon: ClipboardList }, { to: '/siswa', label: 'Data Siswa', icon: Users }, { to: '/designation', label: 'Riwayat WhatsApp', icon: MessageCircle }];

  return (
    <aside className="flex w-full shrink-0 flex-col bg-gradient-to-b from-ink-900 to-ink-950 text-white md:min-h-screen md:w-64">
      <div className="flex items-center gap-3 border-b border-white/10 px-6 py-6">
        <span className="rounded-xl bg-brand-600 p-2 shadow-lg shadow-brand-950/30"><img src="/assets/images.png?v=2" alt="Logo" className="h-6 w-6 object-contain" /></span>
        <div>
          <p className="font-bold tracking-tight">Rapot Digital</p>
          <p className="text-xs text-slate-300">Manajemen Sekolah</p>
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto p-3 md:flex-1 md:flex-col">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${isActive ? 'bg-brand-600 text-white shadow-lg shadow-brand-950/30' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}>
            <Icon size={20} />{label}
          </NavLink>
        ))}
      </nav>
      <div className="hidden border-t border-white/10 p-4 md:block">
        <div className="mb-3 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-brand-100 text-sm font-bold text-ink-900">{user?.name?.slice(0, 1) || 'G'}</div>
          <div className="min-w-0"><p className="truncate text-sm font-semibold">{user?.name}</p><p className="truncate text-xs text-slate-300">{user?.subject || 'Guru'}</p></div>
        </div>
        <button onClick={onLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white"><LogOut size={16} /> Keluar</button>
        <p className="mt-4 flex items-center gap-1.5 text-xs leading-5 text-slate-400"><School size={13} /> SMK Bagimu Negeriku</p>
      </div>
      <div className="flex items-center justify-between px-5 pb-4 md:hidden">
        <span className="text-xs text-slate-300">{user?.name}</span>
        <button onClick={onLogout} className="flex items-center gap-1 text-xs text-slate-300"><LogOut size={14} /> Keluar</button>
      </div>
    </aside>
  );
}
