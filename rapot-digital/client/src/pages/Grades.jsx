import { useEffect, useMemo, useState } from 'react';
import { Save, Search } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { number } from '../utils/format';

const EMPTY = { tugas: '', uts: '', uas: '', praktik: '', remedi: '' };

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export default function Grades() {
  const [subjects, setSubjects] = useState([]);
  const [subjectId, setSubjectId] = useState('');
  const [students, setStudents] = useState([]);
  const [selected, setSelected] = useState('');
  const [values, setValues] = useState(EMPTY);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const subject = useMemo(() => subjects.find((item) => item.id === subjectId), [subjects, subjectId]);
  const needsPraktik = Number(subject?.weightPraktik || 0) > 0;
  const kktp = Number(subject?.kktp || subject?.kkm || 75);

  async function loadGrades(id) {
    const { data } = await api.get(`/grades?subjectId=${id}`);
    setStudents(data.students || []);
    if (data.students?.[0]) choose(data.students[0].id, data.students);
  }

  useEffect(() => {
    api.get('/subjects')
      .then(async ({ data }) => {
        const items = data.subjects || [];
        setSubjects(items);
        if (items[0]) {
          setSubjectId(items[0].id);
          await loadGrades(items[0].id);
        } else {
          setError('Belum ada mapel terhubung ke akun Anda. Minta admin menambahkan mapel/kelas.');
        }
      })
      .catch((e) => setError(e.response?.data?.message || 'Gagal memuat mapel.'));
  }, []);

  function choose(id, source = students) {
    setSelected(id);
    const student = source.find((item) => item.id === id);
    const g = student?.subjectGrade;
    setValues(g ? {
      tugas: g.tugas, uts: g.uts, uas: g.uas, praktik: g.praktik ?? '', remedi: g.remedial ?? '',
    } : EMPTY);
    setNotice('');
    setError('');
  }

  async function changeSubject(id) {
    setSubjectId(id);
    setSelected('');
    setValues(EMPTY);
    setNotice('');
    setError('');
    try { await loadGrades(id); }
    catch (e) { setError(e.response?.data?.message || 'Gagal memuat nilai.'); }
  }

  const weights = {
    tugas: Number(subject?.weightTugas || 0),
    uts: Number(subject?.weightUts || 0),
    uas: Number(subject?.weightUas || 0),
    praktik: needsPraktik ? Number(subject?.weightPraktik || 0) : 0,
  };
  const requiredKeys = ['tugas', 'uts', 'uas', ...(needsPraktik ? ['praktik'] : [])];
  const valid = requiredKeys.every((key) => values[key] !== '' && Number.isFinite(Number(values[key])) && Number(values[key]) >= 0 && Number(values[key]) <= 100);
  const remedialValid = values.remedi === '' || (Number.isFinite(Number(values.remedi)) && Number(values.remedi) >= 0 && Number(values.remedi) <= 100);
  const preview = valid && remedialValid ? (() => {
    const base = { tugas: Number(values.tugas), uts: Number(values.uts), uas: Number(values.uas), praktik: needsPraktik ? Number(values.praktik) : 0 };
    const average = round2(requiredKeys.reduce((sum, key) => sum + base[key] * weights[key] / 100, 0));
    const remedial = values.remedi === '' ? null : Number(values.remedi);
    const finalValues = { ...base };
    if (remedial !== null) {
      const low = requiredKeys.filter((key) => finalValues[key] < kktp).sort((a, b) => finalValues[a] - finalValues[b])[0];
      if (low) finalValues[low] = round2(Math.max(finalValues[low], remedial));
    }
    const finalScore = round2(requiredKeys.reduce((sum, key) => sum + finalValues[key] * weights[key] / 100, 0));
    return { average, finalScore, finished: finalScore >= kktp };
  })() : null;

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        studentId: selected,
        subjectId,
        tugas: values.tugas,
        uts: values.uts,
        uas: values.uas,
        remedi: values.remedi === '' ? undefined : values.remedi,
      };
      if (needsPraktik) payload.praktik = values.praktik;
      await api.post('/grades', payload);
      setNotice('Nilai tersimpan. Nilai akhir dihitung di server dan remedial tidak menurunkan nilai.');
      await loadGrades(subjectId);
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menyimpan nilai.');
    } finally {
      setSaving(false);
    }
  }

  const filtered = students.filter((s) => s.name.toLowerCase().includes(search.toLowerCase()));
  const selectedStudent = students.find((s) => s.id === selected);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[.14em] text-brand-700">Penilaian akademik</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">Input Nilai</h2>
        <p className="mt-2 text-sm text-slate-500">Pilih mapel, isi komponen nilai, dan simpan. Status tuntas mengikuti KKTP/KKM mapel.</p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <label className="block max-w-xl">
          <span className="mb-2 block text-sm font-semibold text-slate-700">Mata pelajaran</span>
          <select value={subjectId} onChange={(e) => changeSubject(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none transition focus:border-brand-500 focus:bg-white">
            {subjects.map((item) => <option key={item.id} value={item.id}>{item.class?.name} - {item.name}</option>)}
            {!subjects.length && <option value="">Belum ada mapel</option>}
          </select>
        </label>
        {subject && (
          <div className="mt-4 grid gap-3 text-sm text-slate-600 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100"><p className="text-xs text-slate-500">KKM/KKTP</p><p className="font-semibold text-slate-900">{kktp}</p></div>
            <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100"><p className="text-xs text-slate-500">Bobot</p><p className="font-semibold text-slate-900">T {weights.tugas}% • UTS {weights.uts}% • UAS {weights.uas}%{needsPraktik ? ` • Praktik ${weights.praktik}%` : ''}</p></div>
            <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100"><p className="text-xs text-slate-500">Jenis</p><p className="font-semibold text-slate-900">{subject.type === 'PRODUKTIF' ? 'Produktif' : 'Umum'}</p></div>
            <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100"><p className="text-xs text-slate-500">Kelas</p><p className="font-semibold text-slate-900">{subject.class?.name}</p></div>
          </div>
        )}
      </section>

      <div className="grid gap-6 xl:grid-cols-[.85fr_1.15fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="font-bold text-slate-900">Pilih siswa</h3>
          <label className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 transition focus-within:border-brand-400 focus-within:bg-white">
            <Search size={17} className="text-slate-400" />
            <input className="w-full bg-transparent py-2.5 text-sm outline-none" placeholder="Cari siswa..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
          <div className="mt-3 max-h-[460px] space-y-2 overflow-y-auto pr-1">
            {filtered.map((s) => (
              <button key={s.id} onClick={() => choose(s.id)} className={`w-full rounded-xl border p-4 text-left transition ${selected === s.id ? 'border-brand-400 bg-brand-50 shadow-sm' : 'border-slate-200 hover:border-brand-200 hover:bg-slate-50'}`}>
                <p className="font-semibold text-slate-900">{s.name}</p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <p className="text-xs text-slate-500">{s.class?.name}</p>
                  {s.subjectGrade ? <StatusBadge finished={s.subjectGrade.isFinished} /> : <span className="text-xs text-slate-400">Belum ada nilai</span>}
                </div>
              </button>
            ))}
            {filtered.length === 0 && <p className="p-4 text-sm text-slate-500">Siswa tidak ditemukan.</p>}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="font-bold text-slate-900">Komponen nilai</h3>
          <p className="mt-1 text-sm text-slate-500">{selectedStudent?.name || 'Pilih siswa di sebelah kiri'}</p>
          <form onSubmit={submit} className="mt-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[['tugas', 'Tugas'], ['uts', 'UTS'], ['uas', 'UAS/SAS'], ...(needsPraktik ? [['praktik', 'Praktik/Proyek']] : []), ['remedi', 'Remedial (opsional)']].map(([key, label]) => (
                <label key={key} className="block">
                  <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
                  <input type="number" min="0" max="100" step="0.01" required={key !== 'remedi'} value={values[key]} onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-lg font-semibold text-slate-900 outline-none transition focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-100" placeholder="0â€“100" />
                </label>
              ))}
            </div>

            <div className="rounded-2xl border border-brand-100 bg-brand-50 p-5">
              <p className="text-sm font-medium text-brand-800">Hasil perhitungan sementara</p>
              <div className="mt-2 grid gap-4 sm:grid-cols-3">
                <div><p className="text-xs text-brand-700">Rata-rata</p><p className="text-3xl font-bold tracking-tight text-brand-900">{preview ? number(preview.average) : '—'}</p></div>
                <div><p className="text-xs text-brand-700">Nilai akhir</p><p className="text-3xl font-bold tracking-tight text-brand-900">{preview ? number(preview.finalScore) : '—'}</p></div>
                <div className="flex items-end">{preview ? <StatusBadge finished={preview.finished} /> : <span className="text-sm text-brand-700">Isi nilai dulu</span>}</div>
              </div>
              <p className="mt-3 text-xs text-brand-800">Remedial tidak menurunkan nilai. Jika di bawah KKTP, remedial mengganti komponen terendah yang belum tuntas.</p>
            </div>

            {error && <p role="alert" className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800 ring-1 ring-brand-100">{error}</p>}
            {notice && <p className="rounded-xl bg-slate-100 p-3 text-sm text-slate-600 ring-1 ring-slate-200">{notice}</p>}
            <button disabled={!selected || !subjectId || !valid || !remedialValid || saving} className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-50">
              <Save size={18} /> {saving ? 'Menyimpan...' : 'Simpan Nilai'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
