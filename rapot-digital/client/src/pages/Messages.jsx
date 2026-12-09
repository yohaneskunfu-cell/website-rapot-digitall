import { useEffect, useState } from 'react';
import { MessageCircle, Send, RefreshCw, ExternalLink, Clock3 } from 'lucide-react';
import api from '../services/api';
import { dateTime } from '../utils/format';

export default function Messages() {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [logs, setLogs] = useState([]);
  const [mode, setMode] = useState('student');
  const [studentId, setStudentId] = useState('');
  const [classId, setClassId] = useState('');
  const [results, setResults] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  async function load() {
    try {
      const [s, c, l] = await Promise.all([api.get('/students'), api.get('/classes'), api.get('/messages/logs')]);
      setStudents(s.data.students);
      setClasses(c.data.classes);
      setLogs(l.data.logs);
      if (!studentId && s.data.students[0]) setStudentId(s.data.students[0].id);
      if (!classId && c.data.classes[0]) setClassId(c.data.classes[0].id);
    } catch (e) {
      setError(e.response?.data?.message || 'Gagal memuat data pesan.');
    }
  }

  useEffect(() => { load(); }, []);

  async function prepare(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const { data } = await api.post('/messages/prepare', mode === 'student' ? { studentId } : { classId });
      setResults(data.results);
      setNotice(data.message);
      const { data: logsData } = await api.get('/messages/logs');
      setLogs(logsData.logs);
    } catch (e) {
      setError(e.response?.data?.message || 'Gagal menyiapkan pesan.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[.14em] text-brand-700">Komunikasi orang tua</p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">Kirim Nilai via WhatsApp</h2>
        <p className="mt-2 text-sm text-slate-500">Siapkan pesan berdasarkan nilai tersimpan, lalu buka WhatsApp untuk diperiksa dan dikirim guru.</p>
      </div>
      <div className="grid gap-6 xl:grid-cols-[.9fr_1.1fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-brand-100 p-3 text-brand-700"><MessageCircle size={23} /></span>
            <div><h3 className="font-bold text-slate-900">Siapkan pesan baru</h3><p className="text-xs text-slate-500">Pilih satu siswa atau seluruh kelas</p></div>
          </div>
          <form onSubmit={prepare} className="mt-6 space-y-5">
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => { setMode('student'); setResults([]) }} className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${mode === 'student' ? 'border-brand-500 bg-brand-50 text-brand-800' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>Satu siswa</button>
              <button type="button" onClick={() => { setMode('class'); setResults([]) }} className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${mode === 'class' ? 'border-brand-500 bg-brand-50 text-brand-800' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>Satu kelas</button>
            </div>
            {mode === 'student' ? (
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Pilih siswa</span>
                <select required value={studentId} onChange={e => setStudentId(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-brand-500">
                  {students.map(s => <option key={s.id} value={s.id}>{s.name} — {s.class.name}</option>)}
                </select>
              </label>
            ) : (
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Pilih kelas</span>
                <select required value={classId} onChange={e => setClassId(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-brand-500">
                  {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
            )}
            <div className="rounded-xl bg-slate-100 p-4 text-xs leading-5 text-slate-600 ring-1 ring-slate-200">
              Pastikan nomor WhatsApp orang tua benar dan nilai sudah diperiksa. Untuk pilihan kelas, sistem menyiapkan tautan masing-masing orang tua; guru membuka dan mengirim setiap pesan.
            </div>
            {error && <p role="alert" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-800 ring-1 ring-brand-100">{error}</p>}
            {notice && <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-600 ring-1 ring-slate-200">{notice}</p>}
            <button disabled={loading || !students.length || (mode === 'class' && !classes.length)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-50">
              <Send size={17} /> {loading ? 'Menyiapkan pesan...' : 'Siapkan pesan WhatsApp'}
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div><h3 className="font-bold text-slate-900">Pesan yang disiapkan</h3><p className="mt-1 text-xs text-slate-500">Pilih Buka WhatsApp untuk mengirim secara manual.</p></div>
            <button onClick={load} className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-brand-700" title="Muat ulang"><RefreshCw size={17} /></button>
          </div>
          <div className="mt-4 space-y-3">
            {results.map((r, i) => (
              <div key={r.logId || r.studentId || i} className="rounded-xl border border-slate-200 p-4 transition hover:border-brand-200">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="font-semibold text-slate-900">{r.studentName}</p>{r.phone ? <p className="mt-1 text-xs text-slate-500">+{r.phone}</p> : <p className="mt-1 text-xs text-slate-500">{r.error}</p>}</div>
                  {r.whatsappUrl && <a href={r.whatsappUrl} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-700">Buka WhatsApp <ExternalLink size={14} /></a>}
                </div>
                <details className="mt-3">
                  <summary className="cursor-pointer text-xs font-semibold text-brand-700">Pratinjau pesan</summary>
                  <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600">{r.message || r.error}</pre>
                </details>
              </div>
            ))}
            {results.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-200 px-4 py-12 text-center">
                <MessageCircle className="mx-auto text-slate-300" size={30} />
                <p className="mt-3 text-sm font-medium text-slate-600">Belum ada pesan disiapkan</p>
                <p className="mt-1 text-xs text-slate-400">Pilih siswa atau kelas lalu tekan tombol siapkan pesan.</p>
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-100 p-5">
          <Clock3 className="text-brand-700" size={20} />
          <div><h3 className="font-bold text-slate-900">Riwayat pesan</h3><p className="text-xs text-slate-500">PREPARED berarti pesan disiapkan, bukan bukti pesan terkirim.</p></div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Siswa</th><th className="px-5 py-3">Nomor tujuan</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Waktu</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map(log => <tr key={log.id} className="transition hover:bg-slate-50/70"><td className="px-5 py-3 font-semibold text-slate-900">{log.studentName}</td><td className="px-5 py-3 text-slate-600">+{log.phone}</td><td className="px-5 py-3"><span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-100">Disiapkan</span></td><td className="px-5 py-3 text-slate-500">{dateTime(log.createdAt)}</td></tr>)}
              {logs.length === 0 && <tr><td colSpan="4" className="px-5 py-8 text-center text-slate-500">Belum ada riwayat pesan.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
