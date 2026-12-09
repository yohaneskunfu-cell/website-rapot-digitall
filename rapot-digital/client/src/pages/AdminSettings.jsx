import { useEffect, useMemo, useState } from 'react';
import { Search, Plus, Edit2, KeyRound, Power, Trash2, School, Users, UserCheck, UserX, GraduationCap } from 'lucide-react';
import api from '../services/api';
import { TEACHER_ROLE_OPTIONS, roleLabel } from '../utils/roles';

const empty = { name: '', username: '', email: '', password: '', role: 'GURU_PRODUKTIF', subject: '', school: '', isActive: true, classIds: [] };

export default function AdminSettings() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [classesModal, setClassesModal] = useState(null);
  const [classes, setClasses] = useState([]);
  const [classOptions, setClassOptions] = useState([]);
  const [classLoading, setClassLoading] = useState(false);
  const [classesLoaded, setClassesLoaded] = useState(false);
  const [selectedClasses, setSelectedClasses] = useState(new Set());
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [classFilter, setClassFilter] = useState('ALL');

  async function load() {
    try { const r = await api.get('/admin/users'); setUsers(r.data.users); }
    catch (e) { setError(e.response?.data?.message || 'Gagal memuat user.'); }
  }
  useEffect(() => { load(); }, []);

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (classLoading) {
      setError('Daftar kelas masih dimuat. Coba lagi sebentar.');
      return;
    }
    const payload = { ...form };
    // Jangan kirim classIds jika daftar kelas gagal dimuat, agar penugasan lama tidak terhapus.
    if (editing && !classesLoaded) delete payload.classIds;
    try {
      if (editing) await api.put(`/admin/users/${editing}`, payload);
      else await api.post('/admin/users', payload);
      setShow(false);
      setForm({ ...empty, classIds: [] });
      setEditing(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menyimpan.');
    }
  }

  async function remove(u) {
    const ownedClasses = u._count?.classes || 0;
    const ownedStudents = u._count?.students || 0;
    if (!confirm(`Hapus akun ${u.name}?\n\n${ownedClasses} kelas miliknya dan ${ownedStudents} siswa akan ikut terhapus. Penugasan kelasnya juga akan dilepas.`)) return;
    try {
      await api.delete(`/admin/users/${u.id}`);
      setError('');
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menghapus user.');
    }
  }

  async function toggle(u) {
    try {
      await api.put(`/admin/users/${u.id}`, { isActive: !u.isActive });
      setError('');
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal mengubah status user.');
    }
  }

  async function open(u = null) {
    setEditing(u?.id || null);
    setForm(u ? {
      name: u.name,
      username: u.username,
      email: u.email || '',
      password: '',
      role: u.role,
      subject: u.subject || '',
      school: u.school || '',
      isActive: u.isActive,
      classIds: [],
    } : { ...empty, classIds: [] });
    setShow(true);
    setError('');
    setClassOptions([]);
    setClassesLoaded(false);
    setClassLoading(true);
    try {
      const r = u
        ? await api.get(`/admin/users/${u.id}/classes`)
        : await api.get('/admin/classes');
      const list = r.data.classes || [];
      setClassOptions(list);
      setClassesLoaded(true);
      if (u) setForm(f => ({ ...f, classIds: list.filter(c => c.selected).map(c => c.id) }));
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memuat daftar kelas. Edit lain tetap bisa disimpan tanpa mengubah kelas.');
    } finally {
      setClassLoading(false);
    }
  }

  function toggleFormClass(classId) {
    setForm(f => ({
      ...f,
      classIds: f.classIds.includes(classId)
        ? f.classIds.filter(id => id !== classId)
        : [...f.classIds, classId],
    }));
  }

  async function openClasses(u) {
    try {
      setClassesModal(u);
      const r = await api.get(`/admin/users/${u.id}/classes`);
      setClasses(r.data.classes);
      setSelectedClasses(new Set(r.data.classes.filter(c => c.selected).map(c => c.id)));
      setError('');
    } catch (err) {
      setClassesModal(null);
      setError(err.response?.data?.message || 'Gagal memuat kelas user.');
    }
  }

  async function saveClasses() {
    try {
      await api.put(`/admin/users/${classesModal.id}/classes`, { classIds: [...selectedClasses] });
      setClassesModal(null);
      setError('');
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menyimpan kelas user.');
    }
  }

  const filtered = useMemo(() => users.filter(u => {
    const q = query.toLowerCase();
    const matchQ = !q || u.name.toLowerCase().includes(q) || u.username.toLowerCase().includes(q);
    const matchStatus = statusFilter === 'ALL' || (statusFilter === 'ACTIVE' ? u.isActive : !u.isActive);
    const matchClass = classFilter === 'ALL' || (classFilter === 'WITH' ? (u._count?.taughtClasses || 0) > 0 : (u._count?.taughtClasses || 0) === 0);
    return matchQ && matchStatus && matchClass;
  }), [users, query, statusFilter, classFilter]);

  const stats = {
    total: users.filter(u => u.role !== 'ADMIN').length,
    active: users.filter(u => u.role !== 'ADMIN' && u.isActive).length,
    inactive: users.filter(u => u.role !== 'ADMIN' && !u.isActive).length,
    withClass: users.filter(u => u.role !== 'ADMIN' && (u._count?.taughtClasses || 0) > 0).length,
  };

  const tiles = [Users, UserCheck, UserX, GraduationCap];
  const statsData = [
    { label: 'Total Guru', value: stats.total },
    { label: 'Guru Aktif', value: stats.active },
    { label: 'Guru Nonaktif', value: stats.inactive },
    { label: 'Sudah Dapat Kelas', value: stats.withClass },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.14em] text-brand-700">Pengaturan Admin</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Kelola Akun Guru</h2>
          <p className="mt-2 text-sm text-slate-500">Kelola akun, role, dan kelas yang diampu guru.</p>
        </div>
        <button onClick={() => open()} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700">
          <Plus size={18} /> Tambah Guru
        </button>
      </div>
      {error && <p role="alert" className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800 ring-1 ring-brand-100">{error}</p>}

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
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-brand-500">
          <option value="ALL">Semua Status</option>
          <option value="ACTIVE">Aktif</option>
          <option value="INACTIVE">Nonaktif</option>
        </select>
        <select value={classFilter} onChange={e => setClassFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-brand-500">
          <option value="ALL">Semua Kelas</option>
          <option value="WITH">Sudah Dapat Kelas</option>
          <option value="WITHOUT">Belum Dapat Kelas</option>
        </select>
        <button onClick={() => { setQuery(''); setStatusFilter('ALL'); setClassFilter('ALL'); }} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-brand-700">Reset</button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr><th className="px-4 py-3">Profil Guru</th><th className="px-4 py-3">Username</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Kelas</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Aksi</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map(u => (
              <tr key={u.id} className="transition hover:bg-slate-50/70">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="grid h-10 w-10 place-items-center rounded-full bg-brand-100 text-sm font-bold text-ink-900">{u.name?.slice(0, 1) || 'G'}</div>
                    <div><p className="font-semibold text-slate-900">{u.name}</p><p className="text-xs text-slate-500">{u.subject || 'Guru'}</p></div>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-600">{u.username}</td>
                <td className="px-4 py-3"><span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{roleLabel(u.role)}</span></td>
                <td className="px-4 py-3"><span className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">{u._count?.taughtClasses || 0} kelas</span></td>
                <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${u.isActive ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-100' : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'}`}>{u.isActive ? 'Aktif' : 'Nonaktif'}</span></td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => open(u)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"><Edit2 size={14} /> Edit</button>
                    <button onClick={() => openClasses(u)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"><School size={14} /> Kelas</button>
                    <button onClick={() => toggle(u)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"><Power size={14} /> {u.isActive ? 'Nonaktifkan' : 'Aktifkan'}</button>
                    <button onClick={() => remove(u)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-800"><Trash2 size={14} /> Hapus</button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan="6" className="px-4 py-10 text-center text-slate-500">Tidak ada data guru.</td></tr>}
          </tbody>
        </table>
      </div>

      {show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="mb-4 flex items-center gap-2 text-xl font-bold text-slate-900"><KeyRound size={20} className="text-brand-700" /> {editing ? 'Edit Guru' : 'Tambah Guru'}</h3>
            <form onSubmit={submit} className="grid gap-3">
              <input className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:bg-white" placeholder="Nama" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
              <input className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:bg-white" placeholder="Username" value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} required />
              <input className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:bg-white" placeholder="Email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              <input className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:bg-white" placeholder={editing ? 'Password baru (opsional)' : 'Password'} type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required={!editing} />
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">Role</span>
                <select className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-brand-500" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                  {TEACHER_ROLE_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                  <option value="ADMIN">Admin</option>
                  {!['GURU_PRODUKTIF', 'GURU_PEMBELAJARAN', 'WALI_KELAS', 'ADMIN'].includes(form.role) && <option value={form.role}>{roleLabel(form.role)}</option>}
                </select>
              </label>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="mb-2 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-700">Kelas yang diampu</p>
                    <p className="text-xs text-slate-500">{form.classIds.length} kelas dipilih</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button type="button" onClick={() => setForm(f => ({ ...f, classIds: classOptions.map(c => c.id) }))} className="text-xs font-semibold text-brand-700 hover:text-brand-800">Pilih semua</button>
                    <button type="button" onClick={() => setForm(f => ({ ...f, classIds: [] }))} className="text-xs font-semibold text-slate-500 hover:text-slate-700">Kosongkan</button>
                  </div>
                </div>
                <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                  {classLoading && <p className="text-xs text-slate-500">Memuat kelas...</p>}
                  {!classLoading && classOptions.length === 0 && <p className="text-xs text-slate-500">Belum ada kelas tersedia.</p>}
                  {classOptions.map(c => (
                    <label key={c.id} className="flex items-start gap-2 rounded-lg border border-slate-200 bg-white p-2 transition hover:border-brand-200">
                      <input type="checkbox" checked={form.classIds.includes(c.id)} onChange={() => toggleFormClass(c.id)} className="mt-0.5 accent-brand-600" />
                      <span className="text-sm text-slate-700">
                        {c.name}
                        <span className="block text-xs text-slate-400">{c.semester}{c.teacher?.name ? ` · ${c.teacher.name}` : ''}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <input className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:bg-white" placeholder="Subject / keterangan" value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} />
              <input className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:bg-white" placeholder="School" value={form.school} onChange={e => setForm(f => ({ ...f, school: e.target.value }))} />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShow(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50">Batal</button>
                <button className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700">Simpan</button>
              </div>
              {error && <p className="text-sm text-brand-800">{error}</p>}
            </form>
          </div>
        </div>
      )}

      {classesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="mb-4 flex items-center gap-2 text-xl font-bold text-slate-900"><School size={20} className="text-brand-700" /> Kelola Kelas - {classesModal.name}</h3>
            <div className="mb-3 flex gap-2">
              <button onClick={() => setSelectedClasses(new Set(classes.map(c => c.id)))} className="text-sm font-semibold text-brand-700 hover:text-brand-800">Pilih Semua</button>
              <button onClick={() => setSelectedClasses(new Set())} className="text-sm font-semibold text-slate-500 hover:text-slate-700">Batalkan Pilihan</button>
            </div>
            <div className="space-y-2">
              {classes.map(c => (
                <label key={c.id} className="flex items-center gap-3 rounded-lg border border-slate-200 p-2 transition hover:border-brand-200 hover:bg-brand-50/50">
                  <input type="checkbox" checked={selectedClasses.has(c.id)} onChange={() => {
                    const next = new Set(selectedClasses);
                    if (next.has(c.id)) next.delete(c.id); else next.add(c.id);
                    setSelectedClasses(next);
                  }} className="accent-brand-600" />
                  <span className="text-sm text-slate-700">{c.name} ({c.semester})</span>
                </label>
              ))}
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setClassesModal(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50">Batal</button>
              <button onClick={saveClasses} className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700">Simpan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
