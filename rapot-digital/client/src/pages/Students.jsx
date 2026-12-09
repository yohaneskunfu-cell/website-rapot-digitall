import { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, MessageCircle, X, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../services/api';
import { waPhone } from '../utils/format';
const empty= { classId: '', name: '', age: 16, region: '', hobby: '', status: 'Aktif', parentName: '', parentPhone: '' };
const PAGE_SIZE = 8;

export default function Students() {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [show, setShow] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [page, setPage] = useState(1);

  async function load() {
    try {
      const [s, c] = await Promise.all([api.get('/students'), api.get('/classes')]);
      setStudents(s.data.students);
      setClasses(c.data.classes);
      if (!form.classId && c.data.classes[0]) setForm(f => ({ ...f, classId: c.data.classes[0].id }));
    } catch (e) {
      setError(e.response?.data?.message || 'Gagal memuat data.');
    }
  }

  useEffect(() => { load(); }, []);

  function openForm(student = null) {
    setEditing(student?.id || null);
    setForm(student
      ? { classId: student.classId, name: student.name, age: student.age, region: student.region, hobby: student.hobby, status: student.status, parentName: student.parentName || '', parentPhone: student.parentPhone || '' }
      : { ...empty, classId: classes[0]?.id || '' });
    setError('');
    setShow(true);
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      if (editing) await api.put(`/students/${editing}`, form);
      else await api.post('/students', form);
      setShow(false);
      setNotice('Data siswa berhasil disimpan.');
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menyimpan siswa.');
    }
  }

  async function remove(student) {
    if (!confirm(`Hapus data ${student.name}? Nilai siswa juga akan terhapus.`)) return;
    try {
      await api.delete(`/students/${student.id}`);
      setNotice('Data siswa dihapus.');
      load();
    } catch (e) {
      setError(e.response?.data?.message || 'Gagal menghapus data.');
    }
  }

  const filtered = students.filter(s => `${s.name} ${s.region} ${s.class.name}`.toLowerCase().includes(search.toLowerCase()));
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const visibleStudents = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  useEffect(() => { setPage(1); }, [search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.14em] text-brand-700">Direktori siswa</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Data Siswa</h2>
          <p className="mt-2 text-sm text-slate-500">Kelola biodata siswa dan kontak orang tua.</p>
        </div>
        <button onClick={() => openForm()} disabled={!classes.length} className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-50">
          <Plus size={17} /> Tambah siswa
        </button>
      </div>

      {!classes.length && <p className="rounded-xl bg-brand-50 p-4 text-sm text-brand-800 ring-1 ring-brand-100">Belum ada kelas untuk akun ini. Minta admin menugaskan kelas terlebih dahulu.</p>}
      {error && !show && <p role="alert" className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800 ring-1 ring-brand-100">{error}</p>}
      {notice && <p className="rounded-xl bg-slate-100 p-3 text-sm text-slate-600 ring-1 ring-slate-200">{notice}</p>}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-4">
          <label className="flex max-w-md items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 transition focus-within:border-brand-400 focus-within:bg-white">
            <Search size={17} className="text-slate-400" />
            <input className="w-full bg-transparent py-2.5 text-sm outline-none" placeholder="Cari nama, daerah, atau kelas..." value={search} onChange={e => setSearch(e.target.value)} />
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Nama / Biodata</th><th className="px-4 py-3">Kelas</th><th className="px-4 py-3">Orang tua</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Aksi</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {visibleStudents.map(s => (
                <tr key={s.id} className="transition hover:bg-slate-50/70">
                  <td className="px-4 py-4"><p className="font-semibold text-slate-900">{s.name}</p><p className="mt-1 text-xs text-slate-500">{s.age} tahun • {s.region} • Hobi: {s.hobby}</p></td>
                  <td className="px-4 py-4 text-slate-600">{s.class.name}</td>
                  <td className="px-4 py-4"><p className="text-slate-700">{s.parentName || '—'}</p><p className="mt-1 text-xs text-slate-500">{s.parentPhone || 'Nomor belum diisi'}</p></td>
                  <td className="px-4 py-4"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${s.status === 'Aktif' ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-100' : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'}`}>{s.status}</span></td>
                  <td className="px-4 py-4">
                    <div className="flex gap-1">
                      <button title="Edit" onClick={() => openForm(s)} className="rounded-lg p-2 text-brand-700 transition hover:bg-brand-50"><Pencil size={16} /></button>
                      <button title="Hapus" onClick={() => remove(s)} className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"><Trash2 size={16} /></button>
                      <a title="Buka WhatsApp" href={s.parentPhone?`https://wa.me/${waPhone(s.parentPhone)}`:undefined} target="_blank" rel="noreferrer" onClick={e => { if (!s.parentPhone) { e.preventDefault(); alert('Isi nomor WhatsApp orang tua terlebih dahulu.') } }} className="rounded-lg p-2 text-brand-700 transition hover:bg-brand-50"><MessageCircle size={16} /></a>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan="5" className="px-4 py-12 text-center text-slate-500">Tidak ada siswa yang cocok.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            {filtered.length
              ? <>Menampilkan <span className="font-semibold text-slate-700">{startIndex + 1}â€“{Math.min(startIndex + PAGE_SIZE, filtered.length)}</span> dari <span className="font-semibold text-slate-700">{filtered.length}</span> siswa</>
              : 'Tidak ada siswa untuk ditampilkan'}
          </p>
          <div className="flex items-center gap-1.5">
            <button type="button" disabled={currentPage === 1} onClick={() => setPage(p => Math.max(1, p - 1))} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">
              <ChevronLeft size={15} /> Sebelumnya
            </button>
            <span className="px-2 text-xs font-semibold text-slate-600">Halaman {currentPage} / {totalPages}</span>
            <button type="button" disabled={currentPage === totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">
              Berikutnya <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>

      {show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-900">{editing ? 'Edit Siswa' : 'Tambah Siswa'}</h3>
                <p className="mt-1 text-sm text-slate-500">Lengkapi biodata dan nomor WhatsApp orang tua.</p>
              </div>
              <button onClick={() => setShow(false)} className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X size={20} /></button>
            </div>
            <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
              {[['name', 'Nama lengkap'], ['age', 'Usia'], ['region', 'Daerah / asal'], ['hobby', 'Hobi'], ['parentName', 'Nama orang tua'], ['parentPhone', 'WhatsApp orang tua (contoh 62812...)']].map(([key, label]) => (
                <label key={key} className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
                  <input required={!['parentName', 'parentPhone'].includes(key)} type={key === 'age' ? 'number' : 'text'} min={key === 'age' ? 5 : undefined} max={key === 'age' ? 100 : undefined} value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-100" />
                </label>
              ))}
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">Kelas</span>
                <select required value={form.classId} onChange={e => setForm(f => ({ ...f, classId: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-brand-500">
                  {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold text-slate-700">Status</span>
                <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-brand-500">
                  <option>Aktif</option><option>Tidak Aktif</option>
                </select>
              </label>
              {error && <p className="rounded-lg bg-brand-50 p-3 text-sm text-brand-800 ring-1 ring-brand-100 sm:col-span-2">{error}</p>}
              <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
                <button type="button" onClick={() => setShow(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50">Batal</button>
                <button className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700">Simpan siswa</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
