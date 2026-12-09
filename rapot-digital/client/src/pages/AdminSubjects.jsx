import { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import api from '../services/api';

const EMPTY = { name: '', type: 'UMUM', kkm: 75, kktp: 75, weightTugas: 20, weightUts: 30, weightUas: 50, weightPraktik: 0, classId: '', teacherId: '' };

export default function AdminSubjects() {
  const [subjects, setSubjects] = useState([]);
  const [classes, setClasses] = useState([]);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function load() {
    const [s, c, u] = await Promise.all([api.get('/admin/subjects'), api.get('/admin/classes'), api.get('/admin/users')]);
    setSubjects(s.data.subjects || []);
    setClasses(c.data.classes || []);
    setUsers((u.data.users || []).filter((x) => x.role !== 'ADMIN'));
  }

  useEffect(() => { load().catch((e) => setError(e.response?.data?.message || 'Gagal memuat data mapel.')); }, []);

  function edit(s) {
    setEditing(s.id);
    setForm({ name: s.name, type: s.type, kkm: s.kkm, kktp: s.kktp, weightTugas: s.weightTugas, weightUts: s.weightUts, weightUas: s.weightUas, weightPraktik: s.weightPraktik, classId: s.classId, teacherId: s.teacherId });
  }

  async function save(e) {
    e.preventDefault(); setError(''); setNotice('');
    try {
      if (editing) await api.put(`/admin/subjects/${editing}`, form);
      else await api.post('/admin/subjects', form);
      setNotice('Mapel tersimpan.');
      setForm(EMPTY); setEditing(null);
      await load();
    } catch (err) { setError(err.response?.data?.message || 'Gagal menyimpan mapel.'); }
  }

  async function remove(id) {
    if (!confirm('Hapus mapel ini? Nilai mapel terkait juga akan terhapus.')) return;
    try { await api.delete(`/admin/subjects/${id}`); await load(); } catch (e) { setError(e.response?.data?.message || 'Gagal hapus mapel.'); }
  }

  async function setWali(classId, waliId) {
    try { await api.put(`/admin/classes/${classId}/wali`, { waliId }); setNotice('Wali kelas diperbarui.'); await load(); }
    catch (e) { setError(e.response?.data?.message || 'Gagal memperbarui wali kelas.'); }
  }

  const waliCandidates = users.filter((u) => ['WALI_KELAS', 'GURU_PEMBELAJARAN', 'GURU_PRODUKTIF', 'TEACHER'].includes(u.role));

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[.14em] text-brand-700">Admin akademik</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">Mapel, Bobot, dan Wali Kelas</h2>
        <p className="mt-2 text-sm text-slate-500">Atur KKTP/bobot per mapel dan wali kelas per kelas.</p>
      </div>
      {error && <p className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800 ring-1 ring-brand-100">{error}</p>}
      {notice && <p className="rounded-xl bg-slate-100 p-3 text-sm text-slate-600 ring-1 ring-slate-200">{notice}</p>}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="font-bold text-slate-900">Wali kelas per kelas</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-2">Kelas</th><th className="px-3 py-2">Wali kelas</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {classes.map((c) => (
                <tr key={c.id}>
                  <td className="px-3 py-2 font-medium text-slate-900">{c.name}</td>
                  <td className="px-3 py-2">
                    <select value={c.waliId || ''} onChange={(e) => setWali(c.id, e.target.value)} className="w-full max-w-sm rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
                      <option value="">- Belum ditetapkan -</option>
                      {waliCandidates.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.username})</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="font-bold text-slate-900">{editing ? 'Edit mapel' : 'Tambah mapel'}</h3>
        <form onSubmit={save} className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <input className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm" placeholder="Nama mapel" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <select className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="UMUM">Umum</option><option value="PRODUKTIF">Produktif</option></select>
          <select className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm" value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })} required><option value="">Pilih kelas</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <select className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm" value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })} required><option value="">Pilih guru</option>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
          {[['kkm','KKM'],['kktp','KKTP'],['weightTugas','Bobot Tugas'],['weightUts','Bobot UTS'],['weightUas','Bobot UAS/SAS'],['weightPraktik','Bobot Praktik']].map(([k,l]) => (
            <label key={k} className="block"><span className="mb-1 block text-xs font-semibold text-slate-600">{l}</span><input type="number" min="0" max="100" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></label>
          ))}
          <div className="flex items-end gap-2 sm:col-span-2 xl:col-span-2">
            <button className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"><Save size={16} /> Simpan</button>
            {editing && <button type="button" onClick={() => { setEditing(null); setForm(EMPTY); }} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Batal</button>}
          </div>
        </form>
      </section>

      <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Kelas</th><th className="px-4 py-3">Mapel</th><th className="px-4 py-3">Guru</th><th className="px-4 py-3">KKTP</th><th className="px-4 py-3">Bobot</th><th className="px-4 py-3">Aksi</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {subjects.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3">{s.class?.name}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{s.name}<div className="text-xs text-slate-500">{s.type}</div></td>
                <td className="px-4 py-3">{s.teacher?.name}</td>
                <td className="px-4 py-3">{s.kktp}</td>
                <td className="px-4 py-3 text-xs text-slate-600">T{s.weightTugas}/UTS{s.weightUts}/UAS{s.weightUas}/P{s.weightPraktik}</td>
                <td className="px-4 py-3"><div className="flex gap-2"><button onClick={() => edit(s)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">Edit</button><button onClick={() => remove(s.id)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"><Trash2 size={14} /></button></div></td>
              </tr>
            ))}
            {!subjects.length && <tr><td colSpan="6" className="px-4 py-8 text-center text-slate-500">Belum ada mapel.</td></tr>}
          </tbody>
        </table>
      </section>
    </div>
  );
}
