import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck2, Check, RefreshCw, Save, Users } from 'lucide-react';
import api from '../services/api';

const DEFAULT_STATUSES = ['HADIR', 'IZIN', 'ALPA', 'BOLOS', 'SAKIT'];
const STATUS_META = {
  HADIR: {
    label: 'Hadir',
    button: 'border-brand-600 bg-brand-600 text-white shadow-sm',
    card: 'border-brand-100 bg-brand-50',
    value: 'text-brand-700',
    dot: 'bg-brand-500',
  },
  IZIN: {
    label: 'Izin',
    button: 'border-amber-500 bg-amber-500 text-white shadow-sm',
    card: 'border-amber-100 bg-amber-50',
    value: 'text-amber-700',
    dot: 'bg-amber-500',
  },
  ALPA: {
    label: 'Alpa',
    button: 'border-rose-600 bg-rose-600 text-white shadow-sm',
    card: 'border-rose-100 bg-rose-50',
    value: 'text-rose-700',
    dot: 'bg-rose-500',
  },
  BOLOS: {
    label: 'Bolos',
    button: 'border-slate-800 bg-slate-800 text-white shadow-sm',
    card: 'border-slate-200 bg-slate-50',
    value: 'text-slate-700',
    dot: 'bg-slate-700',
  },
  SAKIT: {
    label: 'Sakit',
    button: 'border-violet-600 bg-violet-600 text-white shadow-sm',
    card: 'border-violet-100 bg-violet-50',
    value: 'text-violet-700',
    dot: 'bg-violet-500',
  },
};

function localDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function longDate(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' }).format(new Date(`${value}T00:00:00`));
}

export default function Presensi() {
  const [classes, setClasses] = useState([]);
  const [statuses, setStatuses] = useState(DEFAULT_STATUSES);
  const [classId, setClassId] = useState('');
  const [date, setDate] = useState(localDate);
  const [students, setStudents] = useState([]);
  const [draft, setDraft] = useState({});
  const [savedStatuses, setSavedStatuses] = useState({});
  const [recordedCount, setRecordedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const selectedClass = useMemo(() => classes.find((item) => item.id === classId), [classes, classId]);

  async function loadAttendance(id = classId, selectedDate = date) {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/attendance?classId=${id}&date=${selectedDate}`);
      const nextDraft = {};
      const existing = {};
      (data.students || []).forEach((student) => {
        const status = student.attendance?.status;
        if (status) existing[student.id] = status;
        nextDraft[student.id] = status || 'HADIR';
      });
      setStudents(data.students || []);
      setDraft(nextDraft);
      setSavedStatuses(existing);
      setRecordedCount(Object.keys(existing).length);
      setStatuses(data.statuses || DEFAULT_STATUSES);
    } catch (e) {
      setError(e.response?.data?.message || 'Gagal memuat data presensi.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    api.get('/attendance/classes')
      .then(({ data }) => {
        const list = data.classes || [];
        setClasses(list);
        setStatuses(data.statuses || DEFAULT_STATUSES);
        setClassId(list[0]?.id || '');
        if (!list.length) setLoading(false);
      })
      .catch((e) => {
        setError(e.response?.data?.message || 'Gagal memuat daftar kelas.');
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!classId) return;
    setNotice('');
    loadAttendance(classId, date);
  }, [classId, date]);

  const counts = useMemo(() => students.reduce((total, student) => {
    const status = draft[student.id] || 'HADIR';
    total[status] = (total[status] || 0) + 1;
    return total;
  }, { HADIR: 0, IZIN: 0, ALPA: 0, BOLOS: 0, SAKIT: 0 }), [students, draft]);

  const unsaved = useMemo(
    () => students.some((student) => (savedStatuses[student.id] || null) !== (draft[student.id] || null)),
    [students, savedStatuses, draft]
  );

  function markAllHadir() {
    setDraft(Object.fromEntries(students.map((student) => [student.id, 'HADIR'])));
  }

  async function saveAttendance() {
    if (!classId || !students.length) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const records = students.map((student) => ({
        studentId: student.id,
        status: draft[student.id] || 'HADIR',
      }));
      await api.post('/attendance', { classId, date, records });
      setNotice(`Presensi ${selectedClass?.name || ''} tanggal ${longDate(date)} berhasil disimpan.`);
      await loadAttendance();
    } catch (e) {
      setError(e.response?.data?.message || 'Gagal menyimpan presensi.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.15em] text-brand-700">Presensi harian</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Presensi Siswa</h2>
          <p className="mt-2 text-sm text-slate-500">Pilih kelas dan tanggal, lalu tandai kehadiran setiap siswa.</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm ring-1 ring-slate-200">
          <CalendarCheck2 size={17} className="text-brand-700" />
          {longDate(date)}
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-100">{error}</p>}
      {notice && <p className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800 ring-1 ring-brand-100">{notice}</p>}
      {!classes.length && !loading && (
        <p className="rounded-xl bg-brand-50 p-4 text-sm text-brand-800 ring-1 ring-brand-100">
          Belum ada kelas yang bisa diisi presensinya. Minta admin menugaskan kelas terlebih dahulu.
        </p>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Kelas</span>
            <select value={classId} onChange={(e) => setClassId(e.target.value)} disabled={!classes.length} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-brand-500 disabled:opacity-50">
              {classes.map((item) => <option key={item.id} value={item.id}>{item.name} · {item._count?.students || 0} siswa</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Tanggal</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-brand-500" />
          </label>
          <div className="flex items-end gap-2">
            <button type="button" onClick={() => setDate(localDate())} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-brand-700">Hari ini</button>
            <button type="button" onClick={() => loadAttendance()} disabled={!classId || loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-brand-700 disabled:opacity-40">
              <RefreshCw size={15} /> Muat
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {statuses.map((status) => {
          const meta = STATUS_META[status] || STATUS_META.HADIR;
          return (
            <div key={status} className={`rounded-2xl border p-4 shadow-sm ${meta.card}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-600">{meta.label}</p>
                  <p className={`mt-1 text-3xl font-bold ${meta.value}`}>{counts[status] || 0}</p>
                </div>
                <span className={`h-3 w-3 rounded-full ${meta.dot}`} />
              </div>
            </div>
          );
        })}
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 font-bold text-slate-900"><Users size={18} className="text-brand-700" /> Daftar Siswa</h3>
            <p className="mt-1 text-xs text-slate-500">
              {selectedClass ? `${selectedClass.name} · ${students.length} siswa` : 'Pilih kelas'}
              {recordedCount > 0 && ` · ${recordedCount} sudah tersimpan`}
            </p>
          </div>
          <button type="button" onClick={markAllHadir} disabled={!students.length || loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-800 transition hover:bg-brand-100 disabled:opacity-40">
            <Check size={15} /> Tandai semua hadir
          </button>
        </div>

        {loading ? (
          <p className="p-6 text-sm text-slate-500">Memuat daftar siswa...</p>
        ) : !students.length ? (
          <p className="p-6 text-sm text-slate-500">Belum ada siswa di kelas ini.</p>
        ) : (
          <div className="max-h-[540px] divide-y divide-slate-100 overflow-y-auto">
            {students.map((student, index) => (
              <div key={student.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-bold text-slate-500">{String(index + 1).padStart(2, '0')}</span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{student.name}</p>
                    <p className="text-xs text-slate-500">Status siswa: {student.status || 'Aktif'}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {statuses.map((status) => {
                    const meta = STATUS_META[status] || STATUS_META.HADIR;
                    const active = (draft[student.id] || 'HADIR') === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setDraft((current) => ({ ...current, [student.id]: status }))}
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${active ? meta.button : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'}`}
                      >
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className={`text-sm ${unsaved ? 'font-semibold text-amber-700' : 'text-slate-500'}`}>
            {unsaved ? 'Ada perubahan yang belum disimpan.' : recordedCount > 0 ? 'Presensi sudah tersimpan.' : 'Belum ada presensi untuk tanggal ini.'}
          </p>
          <button type="button" onClick={saveAttendance} disabled={!students.length || saving || loading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-50">
            <Save size={16} /> {saving ? 'Menyimpan...' : 'Simpan Presensi'}
          </button>
        </div>
      </section>
    </div>
  );
}
