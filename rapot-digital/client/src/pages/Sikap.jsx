import { useEffect, useState } from 'react';
import { Check, ClipboardList } from 'lucide-react';
import api from '../services/api';

const OPTIONS = ['Sangat Baik', 'Baik', 'Cukup', 'Kurang'];
const FIELDS = [
  ['sikap', 'Sikap'],
  ['karakter', 'Karakter'],
  ['kelakuan', 'Kelakuan'],
  ['p5', 'P5'],
  ['kedisiplinan', 'Kedisiplinan'],
];

export default function Sikap() {
  const [students, setStudents] = useState([]);
  const [savedId, setSavedId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/behavior-grades')
      .then(r => setStudents(r.data.students))
      .catch(e => setError(e.response?.data?.message || 'Gagal memuat data sikap.'));
  }, []);

  function update(id, field, value) {
    setStudents(prev => prev.map(s => s.id === id ? { ...s, behaviorGrade: { ...(s.behaviorGrade || {}), [field]: value } } : s));
  }

  async function save(s) {
    const bg = s.behaviorGrade || {};
    try {
      await api.put('/behavior-grades', { studentId: s.id, sikap: bg.sikap, karakter: bg.karakter, kelakuan: bg.kelakuan, p5: bg.p5, kedisiplinan: bg.kedisiplinan, catatan: bg.catatan });
      setError('');
      setSavedId(s.id);
      setTimeout(() => setSavedId(null), 2500);
    } catch (e) {
      setError(e.response?.data?.message || 'Gagal menyimpan penilaian sikap.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[.14em] text-brand-700">Penilaian wali kelas</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">Sikap, Karakter, P5, dan Kedisiplinan</h2>
        <p className="mt-2 text-sm text-slate-500">Kelola penilaian perilaku dan karakter siswa per kelas.</p>
      </div>
      {error && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      <div className="grid gap-4">
        {students.map(s => (
          <div key={s.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-200">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-full bg-brand-100 text-sm font-bold text-ink-900">{s.name?.slice(0, 1) || 'S'}</div>
                <div><p className="font-semibold text-slate-900">{s.name}</p><p className="text-xs text-slate-500">{s.class?.name}</p></div>
              </div>
              {savedId === s.id && <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-100"><Check size={13} /> Tersimpan</span>}
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {FIELDS.map(([field, label]) => (
                <label key={field} className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
                  <select className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:bg-white" value={s.behaviorGrade?.[field] || ''} onChange={e => update(s.id, field, e.target.value)}>
                    <option value="">-</option>
                    {OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </label>
              ))}
            </div>
            <label className="mt-3 block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Catatan</span>
              <textarea className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:bg-white" rows={2} value={s.behaviorGrade?.catatan || ''} onChange={e => update(s.id, 'catatan', e.target.value)} />
            </label>
            <div className="mt-4 flex justify-end">
              <button onClick={() => save(s)} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"><ClipboardList size={16} /> Simpan</button>
            </div>
          </div>
        ))}
        {students.length === 0 && <p className="text-slate-500">Belum ada siswa.</p>}
      </div>
    </div>
  );
}
