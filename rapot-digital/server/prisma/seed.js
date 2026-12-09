import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
const prisma = new PrismaClient();

async function hash(p) { return bcrypt.hash(p, 12); }

async function main() {
  const [adminPw, demoPw, waliPw] = await Promise.all([
    hash('Admin123!'),
    hash('GuruDemo123!'),
    hash('walikelas123!'),
  ]);

  const admin = await prisma.user.upsert({
    where: { username: 'admin.rapot' },
    update: {},
    create: { name: 'pak maul', username: 'admin.rapot', password: adminPw, role: 'ADMIN', subject: 'Admin', school: 'SMK Bagimu Negeriku' },
  });

  const guruDemo = await prisma.user.upsert({
    where: { username: 'guru.pemantau' },
    update: {},
    create: { name: 'guru demo', username: 'guru.pemantau', password: demoPw, role: 'GURU_PEMBELAJARAN', subject: 'Guru UI/UX', school: 'SMK Bagimu Negeriku' },
  });

  const guruBudi = await prisma.user.upsert({
    where: { username: 'guru.budi' },
    update: {},
    create: { name: 'pak budi', username: 'guru.budi', password: demoPw, role: 'GURU_PRODUKTIF', subject: 'Guru produktif', school: 'SMK Bagimu Negeriku' },
  });

  const guruSiti = await prisma.user.upsert({
    where: { username: 'guru.siti' },
    update: {},
    create: { name: 'pak siti', username: 'guru.siti', password: demoPw, role: 'GURU_PRODUKTIF', subject: 'Guru produktif', school: 'SMK Bagimu Negeriku' },
  });

  const guruAndi = await prisma.user.upsert({
    where: { username: 'guru.andi' },
    update: {},
    create: { name: 'pak andi', username: 'guru.andi', password: demoPw, role: 'GURU_PRODUKTIF', subject: 'Guru produktif', school: 'SMK Bagimu Negeriku' },
  });

  const walikelas = await prisma.user.upsert({
    where: { username: 'pak kuri' },
    update: {},
    create: { name: 'pak kuri', username: 'pak kuri', password: waliPw, role: 'WALI_KELAS', subject: 'Guru walikelas', school: 'SMK Bagimu Negeriku' },
  });

  const kelasDefs = [
    { name: 'X RPL', teacherId: guruBudi.id },
    { name: 'X DKV 1', teacherId: guruSiti.id },
    { name: 'X DKV 2', teacherId: guruAndi.id },
    { name: 'X TP', teacherId: guruDemo.id },
    { name: 'X TKP', teacherId: guruBudi.id },
    { name: 'X KULINER 1', teacherId: guruSiti.id },
    { name: 'X KULINER 2', teacherId: guruAndi.id },
    { name: 'XI RPL', teacherId: walikelas.id },
    { name: 'XI DKV', teacherId: guruSiti.id },
    { name: 'XI TP', teacherId: guruBudi.id },
    { name: 'XI TKP', teacherId: guruAndi.id },
    { name: 'XI KULINER 1', teacherId: guruSiti.id },
    { name: 'XI KULINER 2', teacherId: guruAndi.id },
    { name: 'XII RPL', teacherId: guruDemo.id },
    { name: 'XII DKV', teacherId: guruBudi.id },
    { name: 'XII TP', teacherId: guruSiti.id },
    { name: 'XII TKP', teacherId: guruAndi.id },
    { name: 'XII KULINER', teacherId: guruBudi.id },
  ];

  for (const k of kelasDefs) {
    const kelas = await prisma.class.upsert({
      where: { name_teacherId: { name: k.name, teacherId: k.teacherId } },
      update: {},
      create: { name: k.name, teacherId: k.teacherId, semester: 'Genap 2026/2027' },
    });
    await prisma.teacherClass.upsert({
      where: { teacherId_classId: { teacherId: k.teacherId, classId: kelas.id } },
      update: {},
      create: { teacherId: k.teacherId, classId: kelas.id },
    });
  }

  const kelasByName = {};
  for (const k of kelasDefs) {
    const cls = await prisma.class.findUnique({ where: { name_teacherId: { name: k.name, teacherId: k.teacherId } } });
    kelasByName[k.name] = cls;
  }

  const students = [
    { name: 'Ahmad Satu', age: 16, region: 'Jakarta', hobby: 'Membaca', className: 'X RPL' },
    { name: 'Budi Dua', age: 17, region: 'Bandung', hobby: 'Olahraga', className: 'X RPL' },
    { name: 'Citra Satu', age: 16, region: 'Surabaya', hobby: 'Musik', className: 'X DKV 1' },
    { name: 'Dewi Dua', age: 17, region: 'Medan', hobby: 'Lukis', className: 'X DKV 1' },
  ];

  for (const data of students) {
    const cls = kelasByName[data.className];
    if (!cls) continue;
    const existing = await prisma.student.findFirst({ where: { name: data.name, classId: cls.id } });
    if (!existing) {
      const student = await prisma.student.create({
        data: { name: data.name, age: data.age, region: data.region, hobby: data.hobby, status: 'Aktif', teacherId: cls.teacherId, classId: cls.id },
      });
      const vals = data.name.endsWith('Satu') ? [80, 76, 80] : data.name.endsWith('Dua') ? [65, 70, 70] : [90, 88, 92];
      const average = vals.reduce((a, b) => a + b, 0) / 3;
      await prisma.grade.create({
        data: { studentId: student.id, tugas: vals[0], uts: vals[1], remedi: vals[2], average, isFinished: average >= 75 },
      });
    }
  }

  const xiRpl = kelasByName['XI RPL'];
  if (xiRpl) await prisma.class.update({ where: { id: xiRpl.id }, data: { waliId: walikelas.id } });

  const { WEIGHT_PRESETS } = await import('../src/services/grades.js');
  const assignments = await prisma.teacherClass.findMany({ include: { teacher: true, class: true } });
  for (const assignment of assignments) {
    const type = assignment.teacher.role === 'GURU_PRODUKTIF' ? 'PRODUKTIF' : 'UMUM';
    const weights = type === 'PRODUKTIF' ? WEIGHT_PRESETS.PRODUKTIF : WEIGHT_PRESETS.UMUM;
    const name = assignment.teacher.subject || assignment.teacher.name;
    await prisma.subject.upsert({
      where: { name_classId_teacherId: { name, classId: assignment.classId, teacherId: assignment.teacherId } },
      create: { name, type, classId: assignment.classId, teacherId: assignment.teacherId, weightTugas: weights.tugas, weightUts: weights.uts, weightUas: weights.uas, weightPraktik: weights.praktik },
      update: { type },
    });
  }
  for (const name of ['Sepak Bola', 'Basket', 'Pramuka', 'Pencak Silat', 'Band', 'Tari']) {
    await prisma.extracurricular.upsert({ where: { name }, create: { name }, update: {} });
  }

  console.log('Seed selesai. Login: admin.rapot/Admin123! | guru.budi/GuruDemo123! | pak kuri/walikelas123!');
}

main()
  .catch((error) => {
    console.error('Seed gagal:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
