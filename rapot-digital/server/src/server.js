import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import api from './routes/api.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET wajib diisi dengan rahasia minimal 32 karakter pada file .env');
  process.exit(1);
}
const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));
app.use('/api', api);
app.use((_req, res) => res.status(404).json({ message: 'Endpoint tidak ditemukan.' }));
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
});
export default app;

// Saat dijalankan sebagai server biasa (lokal). Di Vercel, app di-export dan
// dijalankan sebagai satu Vercel Function.
if (!process.env.VERCEL) {
  const port = Number(process.env.PORT || 4000);
  app.listen(port, () => console.log(`Rapot Digital API berjalan di http://localhost:${port}`));
}
