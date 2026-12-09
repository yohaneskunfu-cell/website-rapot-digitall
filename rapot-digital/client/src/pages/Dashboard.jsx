import { useEffect, useState } from 'react';
import { ArrowUpRight, GraduationCap, RefreshCw, School, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import MetricCard from '../components/MetricCard';
import StatusBadge from '../components/StatusBadge';
import { number, dateTime } from '../utils/format';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [behaviors, setBehaviors] = useState([]);
  const [error, setError] = useState('');
  const [adminData, setAdminData] = useState(null);
  const [showClasses, setShowClasses] = useState(false);
  const user = JSON.parse(localStorage.getItem('rapot_user') || '{}');
  const isWali = user.role === 'WALI_KELAS' || user.username === 'pak kuri';
  const isAdmin = user.role === 'ADMIN';
  const behaviorRows = behaviors
    .filter(s => s.behaviorGrade)
    .sort((a, b) => new Date(b.behaviorGrade.updatedAt) - new Date(a.behaviorGrade.updatedAt))
    .slice(0, 8);

  async function load() {
    try {
      setError('');
      const r = await api.get('/dashboard');
      if (isAdmin) {
        setAdminData(r.data.admin);
      } else {
        setData(r.data);
        if (isWali) {
          const b = await api.get('/behavior-grades');
          setBehaviors(b.data.students);
        }
      }
    } catch (e) {
      setError(e.response?.data?.message || 'Gagal memuat dashboard.');
    }
  }

  useEffect(() => { load(); }, []);

  const refreshButton = (
    <button onClick={load} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-brand-200 hover:text-brand-700">
      <RefreshCw size={17} /> Perbarui data
    </button>
  );

  const errorBox = error && (
    <p role="alert" className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800 ring-1 ring-brand-100">{error}</p>
  );

  if (isAdmin) {
    return (
      <div className="space-y-7">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.14em] text-brand-700">Panel administrasi</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">Dashboard Admin</h2>
            <p className="mt-2 text-sm text-slate-500">Ringkasan data guru, kelas, dan distribusi pengampu.</p>
          </div>
          {refreshButton}
        </div>
        {errorBox}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard kind="classes" title="Total Guru" value={adminData?.totalTeachers ?? '-'} note="Akun guru terdaftar" />
          <MetricCard kind="done" title="Guru Aktif" value={adminData?.activeTeachers ?? '-'} note="Akun aktif" />
          <MetricCard kind="remedial" title="Guru Nonaktif" value={adminData?.inactiveTeachers ?? '-'} note="Akun nonaktif" />
          <MetricCard kind="students" title="Total Kelas" value={adminData?.totalClasses ?? '-'} note="Kelas terdaftar" />
        </div>
        <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div><h3 className="font-bold text-slate-900">Aktivitas Guru Terbaru</h3><p className="mt-1 text-xs text-slate-500">Guru yang baru ditambahkan atau diperbarui</p></div>
              <Link to="/guru" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800">Kelola guru <ArrowUpRight size={16} /></Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Nama</th><th className="px-5 py-3">Username</th><th className="px-5 py-3">Kelas</th><th className="px-5 py-3">Status</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {adminData?.recentTeachers?.map(row => (
                    <tr key={row.id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-4 font-semibold text-slate-800">{row.name}<p className="mt-1 text-xs font-normal text-slate-400">{dateTime(row.createdAt)}</p></td>
                      <td className="px-5 py-4 text-slate-600">{row.username}</td>
                      <td className="px-5 py-4 text-slate-600">{row.classes.length ? row.classes.join(', ') : '-'}</td>
                      <td className="px-5 py-4"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${row.isActive ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-100' : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'}`}>{row.isActive ? 'Aktif' : 'Nonaktif'}</span></td>
                    </tr>
                  ))}
                  {adminData && adminData.recentTeachers.length === 0 && <tr><td colSpan="4" className="px-5 py-10 text-center text-slate-500">Belum ada guru terdaftar.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="rounded-xl bg-brand-100 p-3 text-brand-700"><School size={24} /></span>
              <div><h3 className="font-bold text-slate-900">Distribusi Guru per Kelas</h3><p className="text-xs text-slate-500">Jumlah guru dan siswa per kelas</p></div>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {adminData?.classDistribution?.slice(0, 6).map(c => (
                <div key={c.id} className="flex h-full items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-brand-200">
                  <div><p className="font-semibold text-slate-900">{c.name}</p><p className="mt-1 text-xs text-slate-500">{c.studentCount} siswa</p></div>
                  <span className="rounded-lg bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700">{c.teacherCount} guru</span>
                </div>
              ))}
            </div>
            {adminData && adminData.classDistribution.length === 0 && <p className="mt-5 text-sm text-slate-500">Belum ada kelas terdaftar.</p>}
            <button onClick={() => setShowClasses(true)} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-800">Lihat Semua Kelas <ArrowUpRight size={16} /></button>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/guru" className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"><Plus size={18} /> Tambah Guru</Link>
              <Link to="/admin" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-brand-200 hover:text-brand-700"><School size={18} /> Kelola Kelas</Link>
            </div>
          </section>
        </div>
        {showClasses && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
            <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
              <h3 className="mb-4 text-xl font-bold text-slate-900">Semua Kelas</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {adminData?.classDistribution?.map(c => (
                  <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-4">
                    <p className="font-semibold text-slate-900">{c.name}</p>
                    <p className="mt-1 text-xs text-slate-500">{c.studentCount} siswa</p>
                    <p className="mt-2 text-xs font-semibold text-brand-700">{c.teacherCount} guru</p>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex justify-end">
                <button onClick={() => setShowClasses(false)} className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">Tutup</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div><p className="text-xs font-bold uppercase tracking-[.14em] text-brand-700">Ringkasan akademik</p><h2 className="mt-1 text-2xl font-bold text-slate-900">Dashboard Penilaian</h2><p className="mt-2 text-sm text-slate-500">Pantau status penilaian kelas yang kamu ampu.</p></div>
        {refreshButton}
      </div>
      {errorBox}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard kind="students" title="Total Siswa Aktif" value={data?.metrics.totalStudents ?? '-'} note="Siswa aktif yang diampu" />
        <MetricCard kind="done" title="Sudah Tuntas" value={data?.metrics.finished ?? '-'} note={`KKM ${data?.kkm ?? 75} atau lebih`} />
        <MetricCard kind="remedial" title="Perlu Remedi" value={data?.metrics.needsRemedial ?? '-'} note="Siswa dengan mapel belum tuntas" />
        <MetricCard kind="classes" title="Kelas Diampu" value={data?.metrics.classCount ?? '-'} note="Kelas milik akun guru" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div><h3 className="font-bold text-slate-900">{isWali ? 'Sikap terbaru' : 'Nilai terbaru'}</h3><p className="mt-1 text-xs text-slate-500">{isWali ? 'Pembaruan sikap terakhir' : 'Pembaruan nilai terakhir'}</p></div>
            {!isWali && <Link to="/nilai" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800">Input nilai <ArrowUpRight size={16} /></Link>}
          </div>
          <div className="overflow-x-auto">
            {isWali ? (
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Nama siswa</th><th className="px-5 py-3">Kelas</th><th className="px-5 py-3">Sikap</th><th className="px-5 py-3">Karakter</th><th className="px-5 py-3">Kelakuan</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {behaviorRows.map(s => <tr key={s.id} className="transition hover:bg-slate-50/70"><td className="px-5 py-4 font-semibold text-slate-800">{s.name}<p className="mt-1 text-xs font-normal text-slate-400">{dateTime(s.behaviorGrade.updatedAt)}</p></td><td className="px-5 py-4 text-slate-600">{s.class?.name || '-'}</td><td className="px-5 py-4">{s.behaviorGrade.sikap || '-'}</td><td className="px-5 py-4">{s.behaviorGrade.karakter || '-'}</td><td className="px-5 py-4">{s.behaviorGrade.kelakuan || '-'}</td></tr>)}
                  {behaviors.length === 0 && <tr><td colSpan="5" className="px-5 py-10 text-center text-slate-500">Belum ada data siswa.</td></tr>}
                  {behaviors.length > 0 && behaviorRows.length === 0 && <tr><td colSpan="5" className="px-5 py-10 text-center text-slate-500">Belum ada penilaian sikap tersimpan.</td></tr>}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Nama siswa</th><th className="px-5 py-3">Kelas</th><th className="px-5 py-3">Rata-rata</th><th className="px-5 py-3">Status</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {data?.recentGrades?.map(row => <tr key={row.student.id} className="transition hover:bg-slate-50/70"><td className="px-5 py-4 font-semibold text-slate-800">{row.student.name}<p className="mt-1 text-xs font-normal text-slate-400">{dateTime(row.updatedAt)}</p></td><td className="px-5 py-4 text-slate-600">{row.student.class.name}</td><td className="px-5 py-4 font-semibold text-slate-900">{number(row.average)}</td><td className="px-5 py-4"><StatusBadge finished={row.isFinished} /></td></tr>)}
                  {data && data.recentGrades.length === 0 && <tr><td colSpan="4" className="px-5 py-10 text-center text-slate-500">Belum ada data tersimpan.</td></tr>}
                </tbody>
              </table>
            )}
          </div>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3"><span className="rounded-xl bg-brand-100 p-3 text-brand-700"><GraduationCap size={24} /></span><div><h3 className="font-bold text-slate-900">Kelas yang diampu</h3><p className="text-xs text-slate-500">Daftar kelas aktif</p></div></div>
          <div className="mt-5 space-y-3">{data?.classes?.map(c => <div key={c.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-4"><div><p className="font-semibold text-slate-900">{c.name}</p><p className="mt-1 text-xs text-slate-500">{c.semester}</p></div><span className="rounded-lg bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700">{c._count.students} siswa</span></div>)}{data && data.classes.length === 0 && <p className="text-sm text-slate-500">Belum ada kelas. Tambahkan kelas melalui database atau panel administrasi.</p>}</div>
          <Link to="/siswa" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:text-brand-800">Kelola data siswa <ArrowUpRight size={16} /></Link>
        </section>
      </div>
    </div>
  );
}
