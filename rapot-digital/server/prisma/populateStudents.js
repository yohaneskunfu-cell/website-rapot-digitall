import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const TARGET_PER_CLASS = 20;

// Data contoh yang dapat diedit manual dari halaman Data Siswa.
const MALE_NAMES = [
  'Ahmad', 'Aji', 'Akbar', 'Aldi', 'Alif', 'Andika', 'Arif', 'Bagas', 'Bayu', 'Bima',
  'Cahyo', 'Daffa', 'Danu', 'Dimas', 'Eko', 'Fajar', 'Farhan', 'Fikri', 'Galih', 'Gilang',
  'Hendra', 'Ilham', 'Ikhsan', 'Joko', 'Kevin', 'Lutfi', 'Maulana', 'Naufal', 'Pratama', 'Raffi',
  'Raka', 'Rizky', 'Rudi', 'Satria', 'Tegar', 'Thoriq', 'Wahyu', 'Yudha', 'Zaki', 'Zulfikar',
];

const FEMALE_NAMES = [
  'Aisyah', 'Anisa', 'Aulia', 'Azzahra', 'Bunga', 'Citra', 'Dewi', 'Dinda', 'Elsa', 'Fadhilah',
  'Fani', 'Fitri', 'Hana', 'Indah', 'Intan', 'Jihan', 'Karina', 'Kirana', 'Lestari', 'Maura',
  'Melati', 'Nadia', 'Nabila', 'Novita', 'Putri', 'Rani', 'Rina', 'Salma', 'Salsa', 'Sarah',
  'Shafira', 'Siti', 'Syifa', 'Tania', 'Tiara', 'Vina', 'Wulan', 'Yuni', 'Zahra', 'Zulaikha',
];

const LAST_NAMES = [
  'Pratama', 'Saputra', 'Nugroho', 'Santoso', 'Kurniawan', 'Maulana', 'Ramadhan', 'Hidayat', 'Setiawan', 'Wijaya',
  'Permana', 'Lestari', 'Handayani', 'Anggraini', 'Kusuma', 'Wulandari', 'Sari', 'Putri', 'Utami', 'Suryani',
  'Firmansyah', 'Gunawan', 'Halim', 'Hartono', 'Irawan', 'Jaya', 'Kurnia', 'Lubis', 'Nasution', 'Pangestu',
  'Pradana', 'Rahman', 'Ridwan', 'Siregar', 'Susanto', 'Tanjung', 'Wibowo', 'Yulianto', 'Zahra', 'Zain',
];

const FATHERS = [
  'Agus', 'Ahmad', 'Bambang', 'Dedi', 'Dian', 'Eko', 'Fajar', 'Gunawan', 'Hadi', 'Hendra',
  'Iwan', 'Joko', 'Kurnia', 'Lukman', 'Maman', 'Nandang', 'Rudi', 'Slamet', 'Sutrisno', 'Taufik',
  'Ujang', 'Wahyu', 'Yanto', 'Yusuf', 'Zainal',
];

const MOTHERS = [
  'Aminah', 'Ani', 'Anisa', 'Dewi', 'Diah', 'Euis', 'Fitri', 'Heni', 'Ida', 'Indah',
  'Juju', 'Kartika', 'Lilis', 'Maya', 'Neng', 'Nining', 'Rina', 'Rini', 'Siti', 'Sri',
  'Tuti', 'Wati', 'Wulan', 'Yani', 'Yuliana',
];

const REGIONS = [
  'Kota Bandung', 'Kab. Bandung', 'Kab. Bandung Barat', 'Kota Cimahi', 'Kab. Garut',
  'Kab. Tasikmalaya', 'Kota Tasikmalaya', 'Kab. Cianjur', 'Kab. Sukabumi', 'Kota Sukabumi',
  'Kab. Subang', 'Kab. Purwakarta', 'Kab. Karawang', 'Kab. Bekasi', 'Kota Bekasi',
  'Kota Depok', 'Kota Bogor', 'Kab. Bogor', 'Kota Jakarta Selatan', 'Kota Jakarta Timur',
  'Kota Jakarta Barat', 'Kota Jakarta Pusat', 'Kota Jakarta Utara', 'Kota Tangerang', 'Kab. Tangerang',
  'Kota Serang', 'Kab. Lebak', 'Kota Cirebon', 'Kab. Cirebon', 'Kab. Indramayu',
  'Kab. Majalengka', 'Kab. Kuningan', 'Kab. Sumedang', 'Kota Semarang', 'Kota Surakarta',
  'Kota Yogyakarta', 'Kota Surabaya', 'Kota Malang', 'Kota Denpasar', 'Kota Medan',
  'Kota Palembang', 'Kota Makassar', 'Kota Banjarmasin', 'Kota Pontianak', 'Kota Manado',
];

const HOBBIES = [
  'Futsal', 'Basket', 'Badminton', 'Voli', 'Sepak Bola', 'Renang', 'Lari', 'Pencak Silat',
  'Membaca', 'Menulis', 'Menggambar', 'Melukis', 'Desain Grafis', 'Fotografi', 'Videografi',
  'Memasak', 'Menyanyi', 'Bermusik', 'Menari', 'Coding', 'Gaming', 'Berkebun', 'Konten Kreator',
  'Otomotif', 'Jurnalistik',
];

// RNG deterministik supaya data contoh tidak berubah setiap script dijalankan ulang.
function mulberry32(seed) {
  let value = seed >>> 0;
  return function random() {
    value += 0x6D2B79F5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = mulberry32(20261123);
const pick = (items) => items[Math.floor(random() * items.length)];

function randomPhone() {
  let digits = '';
  for (let i = 0; i < 8; i += 1) digits += Math.floor(random() * 10);
  return `62812${digits}`;
}

function ageForClass(className) {
  const base = className.startsWith('XII') ? 17 : className.startsWith('XI') ? 16 : 15;
  return base + (random() < 0.5 ? 0 : 1);
}

function studentName(usedNames) {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const first = pick(random() < 0.5 ? MALE_NAMES : FEMALE_NAMES);
    const last = pick(LAST_NAMES);
    const name = `${first} ${last}`;
    if (!usedNames.has(name)) {
      usedNames.add(name);
      return { name, lastName: last };
    }
  }
  throw new Error('Tidak cukup kombinasi nama unik.');
}

async function main() {
  const classes = await prisma.class.findMany({
    include: { _count: { select: { students: true } } },
    orderBy: { name: 'asc' },
  });
  const existingStudents = await prisma.student.findMany({ select: { name: true } });
  const usedNames = new Set(existingStudents.map(student => student.name));
  let totalCreated = 0;

  for (const cls of classes) {
    const current = cls._count.students;
    if (current >= TARGET_PER_CLASS) {
      console.log(`${cls.name}: sudah ${current} siswa, dilewati.`);
      continue;
    }

    const records = [];
    for (let i = current; i < TARGET_PER_CLASS; i += 1) {
      const { name, lastName } = studentName(usedNames);
      const isFather = random() < 0.5;
      records.push({
        id: randomUUID(),
        classId: cls.id,
        teacherId: cls.teacherId,
        name,
        age: ageForClass(cls.name),
        region: pick(REGIONS),
        hobby: pick(HOBBIES),
        status: 'Aktif',
        parentName: `${isFather ? 'Bapak' : 'Ibu'} ${pick(isFather ? FATHERS : MOTHERS)} ${lastName}`,
        parentPhone: randomPhone(),
      });
    }

    await prisma.student.createMany({ data: records });
    totalCreated += records.length;
    console.log(`${cls.name}: ${current} -> ${records.length + current} siswa (+${records.length}).`);
  }

  const total = await prisma.student.count();
  console.log(`Selesai. ${totalCreated} siswa baru ditambahkan. Total siswa sekarang: ${total}.`);
}

main()
  .catch((error) => {
    console.error('Populate siswa gagal:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
