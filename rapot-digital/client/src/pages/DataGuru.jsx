import { useEffect, useMemo, useState } from 'react';
import { Search, Users, UserCheck, UserX, BookOpen, Eye, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../services/api';
import { TEACHER_ROLE_OPTIONS, roleLabel } from '../utils/roles';

export default function DataGuru() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [classFilter, setClassFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState(null);
  const PAGE_SIZE = 8;
  const roleFilters = [
    ...TEACHER_ROLE_OPTIONS,
    { value: 'ADMIN', label: 'Admin' },
    ...(users.some(u => u.role === 'TEACHER') ? [{ value: 'TEACHER', label: 'Guru (Umum)' }] : []),
  ];

  useEffect(() => {
    api.get('/admin/users').then(r => setUsers(r.data.users || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const subjects = useMemo(() => [...new Set(users.map(u => u.subject).filter(Boolean))], [users]);

  const filtered = useMemo(() => users.filter(u => {
    const q = query.toLowerCase();
    const matchQ = !q || u.name.toLowerCase().includes(q) || u.username.toLowerCase().includes(q);
    const matchRole = roleFilter === 'ALL' || u.role === roleFilter;
    const matchStatus = statusFilter === 'ALL' || (statusFilter === 'ACTIVE' ? u.isActive : !u.isActive);
    const matchSubject = subjectFilter === 'ALL' || u.subject === subjectFilter;
    const matchClass = classFilter === 'ALL' || (classFilter === 'WITH' ? (u._count?.taughtClasses || 0) > 0 : (u._count?.taughtClasses || 0) === 0);
    return matchQ && matchRole && matchStatus && matchSubject && matchClass;
  }), [users, query, roleFilter, statusFilter, subjectFilter, classFilter]);

  useEffect(() => {
    setPage(1);
  }, [query, roleFilter, statusFilter, subjectFilter, classFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const visibleUsers = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  const stats = {
    total: users.filter(u => u.role !== 'ADMIN').length,
    active: users.filter(u => u.role !== 'ADMIN' && u.isActive).length,
    inactive: users.filter(u => u.role !== 'ADMIN' && !u.isActive).length,
    subjects: subjects.length,
  };

  const tiles = [Users, UserCheck, UserX, BookOpen];
  const statsData = [
    { label: 'Total Guru', value: stats.total },
    { label: 'Guru Aktif', value: stats.active },
    { label: 'Guru Nonaktif', value: stats.inactive },
    { label: 'Total Mata Pelajaran', value: stats.subjects },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-brand-700">Dashboard / Data Guru</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">Data Guru</h2>
        <p className="mt-2 text-sm text-slate-500">Direktori dan informasi seluruh tenaga pengajar.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statsData.map((s, i) => {
          const Icon = tiles[i];
          return (
            <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-200">
              <div className="flex items-center justify-between">
                <div><p className="text-xs text-slate-500">{s.label}</p><p className="mt-2 text-3xl font-bold text-slate-900">{s.value}</p></div>
                <span className={`rounded-xl p-3 ${i === 1 ? 'bg-brand-100 text-brand-700' : i === 2 ? 'bg-slate-200 text-slate-600' : 'bg-brand-50 text-brand-700'}`}><Icon size={22} /></span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Cari nama atau username..." className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-brand-500 focus:bg-white" />
        </div>
        <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-brand-500"><option value="ALL">Semua Role</option>{roleFilters.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}</select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-brand-500"><option value="ALL">Semua Status</option><option value="ACTIVE">Aktif</option><option value="INACTIVE">Nonaktif</option></select>
        <select value={subjectFilter} onChange={e => setSubjectFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-brand-500"><option value="ALL">Semua Mapel</option>{subjects.map(s => <option key={s} value={s}>{s}</option>)}</select>
        <select value={classFilter} onChange={e => setClassFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-brand-500"><option value="ALL">Semua Kelas</option><option value="WITH">Sudah Dapat Kelas</option><option value="WITHOUT">Belum Dapat Kelas</option></select>
        <button onClick={() => { setQuery(''); setRoleFilter('ALL'); setStatusFilter('ALL'); setSubjectFilter('ALL'); setClassFilter('ALL'); setPage(1); }} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-brand-700">Reset</button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? <p className="p-6 text-sm text-slate-500">Memuat data...</p> : (
          <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr><th className="px-4 py-3">Profil Guru</th><th className="px-4 py-3">Username</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Mata Pelajaran</th><th className="px-4 py-3">Kelas</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Aksi</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleUsers.map(u => (
                <tr key={u.id} className="transition hover:bg-slate-50/70">
                  <td className="px-4 py-3"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-full bg-brand-100 text-sm font-bold text-ink-900">{u.name?.slice(0, 1) || 'G'}</div><div><p className="font-semibold text-slate-900">{u.name}</p><p className="text-xs text-slate-500">{u.school || 'SMK Bagimu Negeriku'}</p></div></div></td>
                  <td className="px-4 py-3 text-slate-600">{u.username}</td>
                  <td className="px-4 py-3"><span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{roleLabel(u.role)}</span></td>
                  <td className="px-4 py-3 text-slate-600">{u.subject || '—'}</td>
                  <td className="px-4 py-3"><span className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">{u._count?.taughtClasses || 0} kelas</span></td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${u.isActive ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-100' : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'}`}>{u.isActive ? 'Aktif' : 'Nonaktif'}</span></td>
                  <td className="px-4 py-3"><button onClick={() => setDetail(u)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"><Eye size={14} /> Detail</button></td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan="7" className="px-4 py-12 text-center text-slate-500">Tidak ada data guru ditemukan.</td></tr>}
            </tbody>
          </table>
          </div>
        )}
        {!loading && filtered.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="text-slate-500">
              Menampilkan <span className="font-semibold text-slate-700">{startIndex + 1}â€“{Math.min(startIndex + PAGE_SIZE, filtered.length)}</span> dari <span className="font-semibold text-slate-700">{filtered.length}</span> akun
            </p>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:bg-transparent disabled:hover:text-slate-600"
              >
                <ChevronLeft size={15} /> Sebelumnya
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(number => (
                <button
                  key={number}
                  onClick={() => setPage(number)}
                  aria-current={currentPage === number ? 'page' : undefined}
                  className={`h-9 w-9 rounded-lg text-xs font-bold transition ${currentPage === number ? 'bg-brand-600 text-white' : 'border border-slate-200 text-slate-600 hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700'}`}
                >
                  {number}
                </button>
              ))}
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:bg-transparent disabled:hover:text-slate-600"
              >
                Berikutnya <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}
      </div>

      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="mb-4 flex items-center gap-2 text-xl font-bold text-slate-900"><Eye size={20} className="text-brand-700" /> Detail Guru</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between border-b border-slate-100 pb-2"><span className="text-slate-500">Nama</span><span className="font-semibold text-slate-900">{detail.name}</span></div>
              <div className="flex justify-between border-b border-slate-100 pb-2"><span className="text-slate-500">Username</span><span className="font-semibold text-slate-900">{detail.username}</span></div>
              <div className="flex justify-between border-b border-slate-100 pb-2"><span className="text-slate-500">Role</span><span className="font-semibold text-slate-900">{roleLabel(detail.role)}</span></div>
              <div className="flex justify-between border-b border-slate-100 pb-2"><span className="text-slate-500">Status</span><span className="font-semibold text-slate-900">{detail.isActive ? 'Aktif' : 'Nonaktif'}</span></div>
              <div className="flex justify-between border-b border-slate-100 pb-2"><span className="text-slate-500">Mata Pelajaran</span><span className="font-semibold text-slate-900">{detail.subject || '—'}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Jumlah Kelas</span><span className="font-semibold text-slate-900">{detail._count?.taughtClasses || 0}</span></div>
            </div>
            <div className="mt-5 flex justify-end">
              <button onClick={() => setDetail(null)} className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">Tutup</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
