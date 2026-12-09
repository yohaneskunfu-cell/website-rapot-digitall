import { useEffect, useMemo, useState } from 'react';
import { Save, RefreshCw } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { number } from '../utils/format';

const BEHAVIOR_OPTIONS = ['Sangat Baik', 'Baik', 'Cukup', 'Kurang'];
const RECOMMENDATION_LABEL = {
  'MEMENUHI SYARAT': 'Memenuhi Syarat / Naik Kelas',
  'PERLU PERTIMBANGAN PLENO': 'Perlu Pertimbangan Pleno',
  'BELUM MEMENUHI SYARAT': 'Belum Memenuhi Syarat',
};
const REC_STYLE = {
  'MEMENUHI SYARAT': 'bg-brand-50 text-brand-700 ring-brand-100',
  'PERLU PERTIMBANGAN PLENO': 'bg-slate-100 text-slate-700 ring-slate-200',
  'BELUM MEMENUHI SYARAT': 'bg-slate-200 text-slate-800 ring-slate-300',
};

export default function WaliKelas() {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState('');
  const [recap, setRecap] = useState({ students: [], summary: null, semester: '' });
  const [options, setOptions] = useState({ extracurriculars: [], attendanceStatus: [] });
  const [selectedId, setSelectedId] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [attendanceDraft, setAttendanceDraft] = useState({});
  const [ekskul, setEkskul] = useState({ extracurricularId: '', predicate: 'B', note: '' });
  const [behavior, setBehavior] = useState({ sikap: '', karakter: '', kelakuan: '', p5: '', kedisiplinan: '', catatan: '' });
  const [plenoNote, setPlenoNote] = useState('');
  const [saving, setSaving] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const selected = useMemo(() => recap.students.find((s) => s.id === selectedId), [recap.students, selectedId]);

  async function loadRecap(id = classId) {
    if (!id) return;
    const { data } = await api.get(`/wali/recap?classId=${id}`);
    setRecap(data);
    setClasses(data.classes || []);
    setSelectedId((current) => data.students.some((s) => s.id === current) ? current : data.students[0]?.id || '');
  }

  useEffect(() => {
    Promise.all([api.get('/wali/options'), api.get('/wali/recap')])
      .then(([opt, rec]) => {
        setOptions(opt.data);
        setRecap(rec.data);
        setClasses(rec.data.classes || []);
        setClassId(rec.data.schoolClass?.id || rec.data.classes?.[0]?.id || '');
        setSelectedId(rec.data.students?.[0]?.id || '');
        if (opt.data.extracurriculars?.[0]) setEkskul((e) => ({ ...e, extracurricularId: opt.data.extracurriculars[0].id }));
      })
      .catch((e) => setError(e.response?.data?.message || 'Gagal memuat panel wali kelas.'));
  }, []);

  useEffect(() => {
    if (!selected) return;
    setBehavior({
      sikap: selected.behavior?.sikap || '',
      karakter: selected.behavior?.karakter || '',
      kelakuan: selected.behavior?.kelakuan || '',
      p5: selected.behavior?.p5 || '',
      kedisiplinan: selected.behavior?.kedisiplinan || '',
      catatan: selected.behavior?.catatan || '',
    });
    setPlenoNote(selected.plenoNote || '');
  }, [selectedId, recap]);

  async function changeClass(id) {
    setClassId(id);
    setError('');
    setNotice('');
    try { await loadRecap(id); } catch (e) { setError(e.response?.data?.message || 'Gagal memuat rekap kelas.'); }
  }

  async function saveAttendance() {
    setSaving('attendance'); setError(''); setNotice('');
    try {
      const records = Object.entries(attendanceDraft).map(([studentId, status]) => ({ studentId, date: attendanceDate, status }));
      if (!records.length) return setError('Pilih status kehadiran minimal satu siswa.');
      await api.post('/wali/attendance', { records });
      setNotice('Kehadiran berhasil disimpan.');
      setAttendanceDraft({});
      await loadRecap();
    } catch (e) { setError(e.response?.data?.message || 'Gagal menyimpan kehadiran.'); }
    finally { setSaving(''); }
  }

  async function saveEkskul() {
    if (!selected) return;
    setSaving('ekskul'); setError(''); setNotice('');
    try {
      await api.post('/wali/extracurricular', { studentId: selected.id, ...ekskul });
      setNotice('Ekskul/predikat tersimpan.');
      await loadRecap();
    } catch (e) { setError(e.response?.data?.message || 'Gagal menyimpan ekskul.'); }
    finally { setSaving(''); }
  }

  async function saveBehavior() {
    if (!selected) return;
    setSaving('behavior'); setError(''); setNotice('');
    try {
      await api.post('/wali/behavior', { studentId: selected.id, ...behavior });
      setNotice('Sikap/karakter/P5 tersimpan.');
      await loadRecap();
    } catch (e) { setError(e.response?.data?.message || 'Gagal menyimpan sikap.'); }
    finally { setSaving(''); }
  }

  async function savePromotion(decision) {
    if (!selected) return;
    setSaving('promotion'); setError(''); setNotice('');
    try {
      const { data } = await api.post('/wali/promotion', { studentId: selected.id, semester: recap.semester, plenoNote, decision });
      setNotice(`Rekap kenaikan disimpan: ${RECOMMENDATION_LABEL[data.record?.recommendation] || data.record?.recommendation}.`);
      await loadRecap();
    } catch (e) { setError(e.response?.data?.message || 'Gagal menyimpan rekomendasi.'); }
    finally { setSaving(''); }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.14em] text-brand-700">Panel wali kelas</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Rekap Kelas & Kenaikan</h2>
          <p className="mt-2 text-sm text-slate-500">Rekap nilai per mapel, kehadiran, ekskul, sikap/P5, dan rekomendasi kenaikan.</p>
        </div>
        <div className="flex gap-2">
          <select value={classId} onChange={(e) => changeClass(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500">
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button onClick={() => loadRecap()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"><RefreshCw size={16} /> Muat</button>
        </div>
      </div>

      {error && <p className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800 ring-1 ring-brand-100">{error}</p>}
      {notice && <p className="rounded-xl bg-slate-100 p-3 text-sm text-slate-600 ring-1 ring-slate-200">{notice}</p>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[['Total Siswa', recap.summary?.totalStudents || 0], ['Perlu Perhatian', recap.summary?.needsAttention || 0], ['Mapel Belum Tuntas', recap.summary?.totalUnfinished || 0], ['Total Alpa', recap.summary?.totalAlpa || 0]].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold text-slate-900">{value}</p></div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[.9fr_1.1fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="font-bold text-slate-900">Kehadiran harian</h3>
            <input type="date" value={attendanceDate} onChange={(e) => setAttendanceDate(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm" />
          </div>
          <div className="max-h-[360px] space-y-2 overflow-y-auto pr-1">
            {recap.students.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
                <button onClick={() => setSelectedId(s.id)} className="text-left">
                  <p className="font-semibold text-slate-900">{s.name}</p>
                  <p className="text-xs text-slate-500">Hadir {s.attendance.counts.HADIR}/{s.attendance.total || 0} · Alpa {s.attendance.counts.ALPA} · Bolos {s.attendance.counts.BOLOS}</p>
                </button>
                <select value={attendanceDraft[s.id] || ''} onChange={(e) => setAttendanceDraft((d) => ({ ...d, [s.id]: e.target.value }))} className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-sm">
                  <option value="">-</option>
                  {(options.attendanceStatus || ['HADIR', 'SAKIT', 'IZIN', 'ALPA']).map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
            ))}
          </div>
          <button onClick={saveAttendance} disabled={saving === 'attendance'} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"><Save size={16} /> Simpan Kehadiran</button>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="font-bold text-slate-900">Detail siswa</h3>
          {!selected ? <p className="mt-3 text-sm text-slate-500">Pilih siswa.</p> : (
            <div className="mt-4 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><p className="text-lg font-semibold text-slate-900">{selected.name}</p><p className="text-sm text-slate-500">{selected.className}</p></div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${REC_STYLE[selected.recommendation] || REC_STYLE['PERLU PERTIMBANGAN PLENO']}`}>{RECOMMENDATION_LABEL[selected.recommendation] || selected.recommendation}</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-2">Mapel</th><th className="px-3 py-2">Akhir</th><th className="px-3 py-2">KKTP</th><th className="px-3 py-2">Status</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {selected.subjects.map((m) => (
                      <tr key={m.subjectId}><td className="px-3 py-2">{m.name}</td><td className="px-3 py-2 font-semibold">{number(m.finalScore)}</td><td className="px-3 py-2">{m.kktp}</td><td className="px-3 py-2"><StatusBadge finished={m.isFinished} /></td></tr>
                    ))}
                    {!selected.subjects.length && <tr><td colSpan="4" className="px-3 py-4 text-slate-500">Belum ada nilai mapel.</td></tr>}
                  </tbody>
                </table>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100"><p className="text-xs text-slate-500">Kehadiran</p><p className="font-semibold text-slate-900">Sakit {selected.attendance.counts.SAKIT} · Izin {selected.attendance.counts.IZIN} · Alpa {selected.attendance.counts.ALPA} · Bolos {selected.attendance.counts.BOLOS}</p><p className="text-xs text-slate-500">Persentase hadir {number(selected.attendance.percent)}%</p></div>
                <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100"><p className="text-xs text-slate-500">Ekskul</p><p className="font-semibold text-slate-900">{selected.extracurriculars.map((e) => `${e.name} (${e.predicate})`).join(', ') || 'Belum ada'}</p></div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <select value={ekskul.extracurricularId} onChange={(e) => setEkskul((v) => ({ ...v, extracurricularId: e.target.value }))} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm">
                  {options.extracurriculars.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                </select>
                <select value={ekskul.predicate} onChange={(e) => setEkskul((v) => ({ ...v, predicate: e.target.value }))} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm">{['A', 'B', 'C', 'D'].map((p) => <option key={p} value={p}>Predikat {p}</option>)}</select>
                <button onClick={saveEkskul} disabled={saving === 'ekskul'} className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">Simpan Ekskul</button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {[['sikap', 'Sikap'], ['karakter', 'Karakter'], ['kelakuan', 'Kelakuan'], ['p5', 'P5'], ['kedisiplinan', 'Kedisiplinan']].map(([key, label]) => (
                  <label key={key} className="block">
                    <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
                    <select value={behavior[key]} onChange={(e) => setBehavior((v) => ({ ...v, [key]: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm">
                      <option value="">-</option>
                      {BEHAVIOR_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </label>
                ))}
              </div>
              <textarea value={behavior.catatan} onChange={(e) => setBehavior((v) => ({ ...v, catatan: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm" rows={2} placeholder="Catatan wali kelas" />
              <button onClick={saveBehavior} disabled={saving === 'behavior'} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Simpan Sikap/P5</button>

              <div className="rounded-xl border border-brand-100 bg-brand-50 p-4">
                <p className="text-sm font-semibold text-brand-900">Rekomendasi kenaikan</p>
                <p className="mt-1 text-sm text-brand-800">{RECOMMENDATION_LABEL[selected.recommendation] || selected.recommendation}</p>
                <p className="mt-2 text-xs text-brand-800">Belum tuntas: {selected.unfinishedCount} mapel · Alpa: {selected.attendance.counts.ALPA} · Kehadiran: {number(selected.attendance.percent)}%. Keputusan akhir tetap melalui Rapat Pleno Dewan Guru.</p>
                <textarea value={plenoNote} onChange={(e) => setPlenoNote(e.target.value)} className="mt-3 w-full rounded-xl border border-brand-100 bg-white px-3 py-2.5 text-sm" rows={2} placeholder="Catatan pleno / pertimbangan" />
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={() => savePromotion('')} disabled={saving === 'promotion'} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">Simpan Rekomendasi</button>
                  <button onClick={() => savePromotion('PERLU PERTIMBANGAN PLENO')} disabled={saving === 'promotion'} className="rounded-xl border border-brand-200 bg-white px-4 py-2 text-sm font-semibold text-brand-800 hover:bg-brand-100 disabled:opacity-50">Tandai Pleno</button>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
