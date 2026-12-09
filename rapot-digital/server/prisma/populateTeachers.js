import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { WEIGHT_PRESETS } from '../src/services/grades.js';

const prisma = new PrismaClient();
const DEFAULT_PASSWORD = 'GuruDemo123!';
const WALI_PASSWORD = 'walikelas123!';

const ALL_CLASSES = [
  'X RPL', 'X DKV 1', 'X DKV 2', 'X TP', 'X TKP', 'X KULINER 1', 'X KULINER 2',
  'XI RPL', 'XI DKV', 'XI TP', 'XI TKP', 'XI KULINER 1', 'XI KULINER 2',
  'XII RPL', 'XII DKV', 'XII TP', 'XII TKP', 'XII KULINER',
];

const teachers = [
  { username: 'guru.react1', legacy: ['guru.budi'], name: 'Pak Budi Santoso', role: 'GURU_PRODUKTIF', subject: 'React', classes: ['X RPL', 'XI RPL', 'XII RPL', 'X DKV 1', 'X DKV 2'] },
  { username: 'guru.react2', legacy: ['guru.siti'], name: 'Bu Siti Aminah', role: 'GURU_PRODUKTIF', subject: 'React', classes: ['X RPL', 'XI RPL', 'XII RPL', 'XI DKV', 'XII DKV'] },
  { username: 'guru.flutter1', legacy: ['guru.andi'], name: 'Pak Andi Pratama', role: 'GURU_PRODUKTIF', subject: 'Flutter', classes: ['X RPL', 'XI RPL', 'XII RPL', 'X DKV 1', 'X DKV 2'] },
  { username: 'guru.flutter2', legacy: ['guru.basisdata'], name: 'Bu Rina Kartika', role: 'GURU_PRODUKTIF', subject: 'Flutter', classes: ['X RPL', 'XI RPL', 'XII RPL', 'XI DKV', 'XII DKV'] },
  { username: 'guru.laravel1', legacy: ['guru.mobile'], name: 'Pak Dedi Kurniawan', role: 'GURU_PRODUKTIF', subject: 'Laravel', classes: ['X RPL', 'XI RPL', 'XII RPL', 'X DKV 1', 'X DKV 2'] },
  { username: 'guru.laravel2', legacy: ['guru.fotografi'], name: 'Bu Fitri Handayani', role: 'GURU_PRODUKTIF', subject: 'Laravel', classes: ['X RPL', 'XI RPL', 'XII RPL', 'XI DKV', 'XII DKV'] },
  { username: 'guru.uiux1', legacy: ['guru.videografi'], name: 'Pak Galih Permana', role: 'GURU_PRODUKTIF', subject: 'UI/UX', classes: ['X DKV 1', 'X DKV 2', 'XI DKV', 'XII DKV', 'X RPL'] },
  { username: 'guru.uiux2', legacy: ['guru.gambarteknik'], name: 'Bu Hana Lestari', role: 'GURU_PRODUKTIF', subject: 'UI/UX', classes: ['X DKV 1', 'X DKV 2', 'XI DKV', 'XII DKV', 'XI RPL'] },
  { username: 'guru.pkk1', legacy: ['guru.konstruksi'], name: 'Pak Irfan Maulana', role: 'GURU_PRODUKTIF', subject: 'PKK', classes: ['X RPL', 'X DKV 1', 'X TP', 'X TKP', 'X KULINER 1'] },
  { username: 'guru.pkk2', legacy: ['guru.kuliner'], name: 'Bu Jihan Aulia', role: 'GURU_PRODUKTIF', subject: 'PKK', classes: ['XI RPL', 'X DKV 2', 'XI TP', 'XI TKP', 'X KULINER 2'] },

  { username: 'guru.informatika', legacy: ['guru.pemantau'], name: 'Pak Kurniawan Saputra', role: 'GURU_PEMBELAJARAN', subject: 'Informatika', general: true, classes: [] },
  { username: 'pak kuri', legacy: [], name: 'pak kuri', role: 'WALI_KELAS', subject: 'Wali Kelas XI RPL', general: true, classes: [], waliClass: 'XI RPL', password: WALI_PASSWORD },
  { username: 'guru.matematika', legacy: [], name: 'Bu Dewi Anggraini', role: 'GURU_PEMBELAJARAN', subject: 'Matematika (MTK)', general: true, classes: [] },
  { username: 'guru.bindo', legacy: [], name: 'Bu Lestari Handayani', role: 'GURU_PEMBELAJARAN', subject: 'Bahasa Indonesia', general: true, classes: [] },
  { username: 'guru.bing', legacy: [], name: 'Pak Andi Nugroho', role: 'GURU_PEMBELAJARAN', subject: 'Bahasa Inggris', general: true, classes: [] },
  { username: 'guru.ipas', legacy: ['guru.ipa'], name: 'Bu Maya Kusuma', role: 'GURU_PEMBELAJARAN', subject: 'IPAS', general: true, classes: [] },
  { username: 'guru.sejarah', legacy: ['guru.ips'], name: 'Pak Fajar Ramadhan', role: 'GURU_PEMBELAJARAN', subject: 'Sejarah', general: true, classes: [] },
  { username: 'guru.ppkn', legacy: [], name: 'Bu Sri Wahyuni', role: 'GURU_PEMBELAJARAN', subject: 'PPKn', general: true, classes: [] },
  { username: 'guru.pjok', legacy: [], name: 'Pak Bayu Saputra', role: 'GURU_PEMBELAJARAN', subject: 'PJOK', general: true, classes: [] },
  { username: 'guru.seni', legacy: [], name: 'Bu Indah Permata', role: 'GURU_PEMBELAJARAN', subject: 'Seni Budaya', general: true, classes: [] },
  { username: 'guru.agama', legacy: [], name: 'Pak Ahmad Fauzi', role: 'GURU_PEMBELAJARAN', subject: 'Agama', general: true, classes: [] },
  { username: 'guru.jawa', legacy: [], name: 'Bu Wulan Sari', role: 'GURU_PEMBELAJARAN', subject: 'Bahasa Jawa', general: true, classes: [] },
];

const GENERAL_CLASSES = ['X TP', 'XI TP', 'XII TP', 'X TKP', 'XI TKP', 'XII TKP', 'X KULINER 1', 'X KULINER 2', 'XI KULINER 1', 'XI KULINER 2', 'XII KULINER', 'XI DKV', 'XII DKV'];
function assignGeneralClasses(generalTeachers) {
  generalTeachers.forEach((teacher, index) => {
    const start = (index * 5) % GENERAL_CLASSES.length;
    teacher.classes = Array.from({ length: 5 }, (_, offset) => GENERAL_CLASSES[(start + offset) % GENERAL_CLASSES.length]);
  });
}
assignGeneralClasses(teachers.filter((teacher) => teacher.general));

async function findExistingUser(teacher) {
  const direct = await prisma.user.findUnique({ where: { username: teacher.username } });
  if (direct) return direct;
  for (const username of teacher.legacy || []) {
    const legacy = await prisma.user.findUnique({ where: { username } });
    if (legacy) return legacy;
  }
  return null;
}

async function main() {
  const defaultPassword = await bcrypt.hash(DEFAULT_PASSWORD, 12);
  const waliPassword = await bcrypt.hash(WALI_PASSWORD, 12);
  const users = new Map();

  for (const teacher of teachers) {
    const existing = await findExistingUser(teacher);
    const data = {
      username: teacher.username,
      name: teacher.name,
      role: teacher.role,
      subject: teacher.subject,
      school: 'SMK Bagimu Negeriku',
      isActive: true,
    };
    if (!existing || !existing.password) data.password = teacher.password ? waliPassword : defaultPassword;
    const user = existing
      ? await prisma.user.update({ where: { id: existing.id }, data })
      : await prisma.user.create({ data: { ...data, password: teacher.password ? waliPassword : defaultPassword } });
    users.set(teacher.username, user);
    console.log(`${existing ? 'Update' : 'Create'}: ${teacher.username}`);
  }

  const dbClasses = await prisma.class.findMany({ where: { name: { in: ALL_CLASSES } }, select: { id: true, name: true } });
  const classIdsByName = new Map();
  for (const cls of dbClasses) {
    if (!classIdsByName.has(cls.name)) classIdsByName.set(cls.name, []);
    classIdsByName.get(cls.name).push(cls.id);
  }

  const assignments = [];
  for (const teacher of teachers) {
    const user = users.get(teacher.username);
    for (const className of teacher.classes) {
      for (const classId of classIdsByName.get(className) || []) assignments.push({ teacherId: user.id, classId });
    }
  }

  const managedIds = [...users.values()].map((user) => user.id);
  await prisma.$transaction([
    prisma.teacherClass.deleteMany({ where: { teacherId: { in: managedIds } } }),
    prisma.teacherClass.createMany({ data: assignments, skipDuplicates: true }),
  ]);

  // Pastikan wali kelas terhubung ke kelas binaan
  for (const teacher of teachers.filter((t) => t.waliClass)) {
    const wali = users.get(teacher.username);
    const ids = classIdsByName.get(teacher.waliClass) || [];
    for (const id of ids) await prisma.class.update({ where: { id }, data: { waliId: wali.id } });
  }

  // Sinkron Subject agar nilai per mapel siap dipakai
  for (const teacher of teachers) {
    const user = users.get(teacher.username);
    const type = teacher.role === 'GURU_PRODUKTIF' ? 'PRODUKTIF' : 'UMUM';
    const weights = type === 'PRODUKTIF' ? WEIGHT_PRESETS.PRODUKTIF : WEIGHT_PRESETS.UMUM;
    for (const className of teacher.classes) {
      for (const classId of classIdsByName.get(className) || []) {
        await prisma.subject.upsert({
          where: { name_classId_teacherId: { name: teacher.subject, classId, teacherId: user.id } },
          create: { name: teacher.subject, type, classId, teacherId: user.id, weightTugas: weights.tugas, weightUts: weights.uts, weightUas: weights.uas, weightPraktik: weights.praktik, kkm: 75, kktp: 75 },
          update: { type },
        });
      }
    }
  }

  for (const name of ['Sepak Bola', 'Basket', 'Pramuka', 'Pencak Silat', 'Band', 'Tari']) {
    await prisma.extracurricular.upsert({ where: { name }, create: { name }, update: {} });
  }

  console.log(`Populate selesai. Guru: ${teachers.length}, assignments: ${assignments.length}.`);
  console.log(`Password default guru: ${DEFAULT_PASSWORD}; pak kuri: ${WALI_PASSWORD}`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
