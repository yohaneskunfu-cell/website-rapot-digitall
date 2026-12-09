import 'dotenv/config';
import { prisma } from '../src/db.js';
import { WEIGHT_PRESETS } from '../src/services/grades.js';

async function main() {
  const wali = await prisma.user.findUnique({ where: { username: 'pak kuri' } });
  if (wali) {
    await prisma.user.update({ where: { id: wali.id }, data: { role: 'WALI_KELAS' } });
    const homeroom = await prisma.class.findFirst({ where: { name: 'XI RPL' } });
    if (homeroom) await prisma.class.update({ where: { id: homeroom.id }, data: { waliId: wali.id } });
  }

  const assignments = await prisma.teacherClass.findMany({
    include: { teacher: true, class: true },
    orderBy: [{ class: { name: 'asc' } }, { teacher: { name: 'asc' } }],
  });

  for (const assignment of assignments) {
    const type = assignment.teacher.role === 'GURU_PRODUKTIF' ? 'PRODUKTIF' : 'UMUM';
    const weights = type === 'PRODUKTIF' ? WEIGHT_PRESETS.PRODUKTIF : WEIGHT_PRESETS.UMUM;
    const name = assignment.teacher.subject || assignment.teacher.name;
    await prisma.subject.upsert({
      where: {
        name_classId_teacherId: { name, classId: assignment.classId, teacherId: assignment.teacherId },
      },
      create: {
        name,
        type,
        classId: assignment.classId,
        teacherId: assignment.teacherId,
        weightTugas: weights.tugas,
        weightUts: weights.uts,
        weightUas: weights.uas,
        weightPraktik: weights.praktik,
      },
      update: { type },
    });
  }

  for (const name of ['Sepak Bola', 'Basket', 'Pramuka', 'Pencak Silat', 'Band', 'Tari']) {
    await prisma.extracurricular.upsert({ where: { name }, create: { name }, update: {} });
  }

  const subjectCount = await prisma.subject.count();
  const exkulCount = await prisma.extracurricular.count();
  console.log(`Seed akademik selesai: ${subjectCount} mapel, ${exkulCount} ekstrakurikuler.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => prisma.$disconnect());
