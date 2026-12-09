# Rapot Digital

Starter project sesuai PRD: React + Tailwind CSS, Express, MySQL, Prisma, JWT, nilai otomatis, dan tautan WhatsApp yang dibuka oleh guru.

## Prasyarat
- Node.js 20+
- MySQL 8+

## 1. Siapkan database
Buat database MySQL:
```sql
CREATE DATABASE rapot_digital CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

## 2. Jalankan backend
```powershell
cd server
Copy-Item .env.example .env
```
Edit `server/.env`, isi `DATABASE_URL` dengan user/password MySQL lokal dan ganti `JWT_SECRET` dengan rahasia acak yang panjang.

Lalu jalankan:
```bash
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run seed
npm run populate
npm run seed:students
npm run dev
```
API berjalan di http://localhost:4000.

Akun demo setelah seed + populate: `guru.react1` / `GuruDemo123!` (guru), `pak kuri` / `walikelas123!` (wali kelas), `admin.rapot` / `Admin123!` (admin). Segera ganti password untuk penggunaan nyata.

`npm run populate` mengisi 22 guru contoh: 10 guru produktif (React, Flutter, Laravel, UI/UX, dan PKK masing-masing 2 guru) dan 12 guru pembelajaran (Bahasa Indonesia, Bahasa Inggris, PPKn, BK, Matematika, IPAS, Seni Budaya, Agama, Sejarah, Informatika, Bahasa Jawa, PJOK). Setiap guru memegang satu mapel dan 5 kelas. Semua akun guru contoh memakai password `GuruDemo123!`, kecuali `pak kuri` yang tetap `walikelas123!`. Data dapat diedit dari Pengaturan Admin. Contoh username: `guru.react1`, `guru.flutter1`, `guru.laravel1`, `guru.uiux1`, `guru.pkk1`, `guru.informatika`, `guru.matematika`, `guru.bindo`, `guru.bing`, `guru.ipas`, `guru.sejarah`, `guru.ppkn`, `guru.pjok`, `guru.seni`, `guru.agama`, `guru.jawa`.

`npm run seed:students` melengkapi setiap kelas menjadi 20 siswa contoh dengan nama, usia, daerah, hobi, nama orang tua, dan nomor WhatsApp acak. Script aman dijalankan ulang: kelas yang sudah berisi 20 siswa atau lebih akan dilewati. Semua data dapat diedit manual lewat halaman Data Siswa.

## 3. Jalankan frontend
Buka terminal kedua:
```powershell
cd client
Copy-Item .env.example .env
npm install
npm run dev
```
Buka URL yang ditampilkan Vite (biasanya http://localhost:5173).

## Fitur
- Login/logout JWT; role: `ADMIN`, `GURU_PRODUKTIF`, `GURU_PEMBELAJARAN`, `WALI_KELAS`.
- Dashboard metrik admin/guru/wali kelas dari database.
- CRUD siswa dan nomor WhatsApp orang tua.
- Input nilai per mapel: Tugas, UTS, UAS/SAS, Praktik/Proyek Kejuruan, Remedial. Bobot default umum `20/30/50`, produktif `15/25/30/30`; KKTP default 75; remedial tidak menurunkan nilai. Aturan di `server/src/services/grades.js`.
- Panel Wali Kelas: rekap nilai mapel, kehadiran S/I/A + %, ekskul/predikat, sikap/karakter/kelakuan/P5/kedisiplinan, rekomendasi kenaikan kelas (keputusan akhir tetap rapat pleno). Aturan di `server/src/services/promotion.js`.
- Admin: kelola akun guru, kelas ampu, mapel/KKTP/bobot, dan wali kelas per kelas.
- WhatsApp: siapkan pesan via `wa.me`; log status `PREPARED` (bukan terkirim otomatis).

## Catatan penting sebelum produksi
- Ganti akun demo dan JWT secret.
- Gunakan HTTPS, pembatasan percobaan login, backup database, dan kebijakan akses yang sesuai.
- Tambahkan persetujuan orang tua serta pemeriksaan nomor telepon sebelum mengirim nilai.
- Data nilai bersifat pribadi. Jangan menaruh nomor telepon atau nilai siswa dalam URL selain teks pesan yang memang disiapkan untuk WhatsApp.
- Role guru yang tersedia: Guru Produktif dan Guru Pembelajaran. Akun lama dengan role Guru (Umum) tetap dapat diedit dan dipindahkan ke role baru.
- Kelas ditugaskan ke guru melalui form tambah/edit guru atau tombol Kelas di panel admin. Satu kelas dapat diampu beberapa guru, dan API memvalidasi akses kelas/siswa berdasarkan penugasan tersebut.
