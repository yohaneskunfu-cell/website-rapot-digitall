import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpenCheck, LockKeyhole, UserRound, ArrowRight, Info } from 'lucide-react';
import api from '../services/api';

const demoAccounts = [
  { role: 'Admin', username: 'admin.rapot', password: 'Admin123!' },
  { role: 'Guru Produktif', username: 'guru.react1', password: 'GuruDemo123!' },
  { role: 'Wali Kelas', username: 'pak kuri', password: 'walikelas123!' },
];

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [show, setShow] = useState(false);
  const navigate = useNavigate();

  function fillAccount(account) {
    setUsername(account.username);
    setPassword(account.password);
    setError('');
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { username: username.trim(), password });
      localStorage.setItem('rapot_token', data.token);
      localStorage.setItem('rapot_user', JSON.stringify(data.user));
      onLogin(data.user);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Tidak dapat terhubung ke server. Pastikan backend berjalan.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-slate-100 lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-ink-950 via-ink-900 to-brand-800 p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-brand-400/10 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/20"><img src="/assets/images.png?v=2" alt="Logo" className="h-10 w-10 rounded-lg object-contain" /></span>
          <div>
            <p className="text-xl font-bold tracking-tight">Rapot Digital</p>
            <p className="text-sm text-slate-300">Sistem Penilaian Siswa</p>
          </div>
        </div>
        <div className="relative max-w-lg">
          <p className="mb-4 text-sm font-bold uppercase tracking-[.2em] text-brand-200">Guru dalam satu sistem</p>
          <h1 className="text-5xl font-bold leading-tight">Kelola nilai dengan lebih mudah dan terarah.</h1>
          <p className="mt-6 text-lg leading-8 text-slate-200">Pantau kemajuan belajar, kelola data siswa, dan siapkan laporan nilai untuk orang tua.</p>
          <div className="mt-10 flex gap-3">
            <span className="h-1 w-12 rounded-full bg-brand-400" />
            <span className="h-1 w-6 rounded-full bg-white/30" />
            <span className="h-1 w-6 rounded-full bg-white/30" />
          </div>
        </div>
        <p className="relative text-sm text-slate-300">SMK Bagimu Negeriku</p>
      </section>

      <section className="flex items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden flex items-center gap-3">
            <span className="inline-flex rounded-2xl bg-brand-100 p-3 text-brand-700"><BookOpenCheck size={28} /></span>
            <div><p className="text-2xl font-bold">Rapot Digital</p><p className="text-sm text-slate-500">Sistem Penilaian Siswa</p></div>
          </div>
          <p className="text-sm font-bold uppercase tracking-widest text-brand-700">Portal Guru</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900">Masuk ke akun Anda</h2>
          <p className="mt-2 text-slate-500">Gunakan username dan password guru.</p>

          <form onSubmit={submit} className="mt-8 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Username</span>
              <span className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-brand-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-100">
                <UserRound size={18} className="text-slate-400" />
                <input className="w-full border-0 bg-transparent py-3.5 text-sm outline-none" value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" required />
              </span>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Password</span>
              <span className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-brand-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-100">
                <LockKeyhole size={18} className="text-slate-400" />
                <input type={show ? 'text' : 'password'} className="w-full border-0 bg-transparent py-3.5 text-sm outline-none" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required />
                <button type="button" onClick={() => setShow(s => !s)} className="text-xs font-semibold text-brand-700 hover:text-brand-800">{show ? 'Sembunyi' : 'Lihat'}</button>
              </span>
            </label>
            {error && <p role="alert" className="rounded-xl bg-brand-50 p-3 text-sm text-brand-800 ring-1 ring-brand-100">{error}</p>}
            <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3.5 font-semibold text-white shadow-lg shadow-brand-600/20 transition hover:bg-brand-700 disabled:opacity-60">
              {loading ? 'Memeriksa...' : 'Login sebagai Guru'}<ArrowRight size={18} />
            </button>
          </form>

          <div className="mt-6 rounded-2xl border border-brand-200 bg-brand-50/70 p-5">
            <p className="flex items-center gap-2 text-sm font-bold text-brand-900"><Info size={16} /> Info akun untuk guru</p>
            <p className="mt-1 text-xs text-slate-600">Gunakan akun di bawah untuk melihat dan menilai. Klik <span className="font-semibold">Isi</span> untuk mengisi form otomatis.</p>
            <div className="mt-3 space-y-2">
              {demoAccounts.map(account => (
                <div key={account.username} className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2 ring-1 ring-brand-100">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-500">{account.role}</p>
                    <p className="truncate text-sm font-medium text-slate-800">{account.username} <span className="text-slate-400">/</span> {account.password}</p>
                  </div>
                  <button type="button" onClick={() => fillAccount(account)} className="shrink-0 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700">Isi</button>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-500">Segera ganti password akun ini sebelum dipakai sungguhan.</p>
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">© 2026 Rapot Digital • SMK Bagimu Negeriku</p>
        </div>
      </section>
    </div>
  );
}
