import { prisma } from '../db.js';
import { studentAccessWhere } from '../services/access.js';

export async function listBehaviorGrades(req, res) {
  const students = await prisma.student.findMany({
    where: studentAccessWhere(req.user),
    include: { class: true, behaviorGrade: true },
    orderBy: { name: 'asc' }
  });
  res.json({ students });
}

export async function saveBehaviorGrade(req, res) {
  const { studentId, sikap, karakter, kelakuan, p5, kedisiplinan, catatan } = req.body || {};
  if (!studentId) return res.status(400).json({ message: 'studentId wajib.' });
  const student = await prisma.student.findFirst({ where: { id: studentId, ...studentAccessWhere(req.user) } });
  if (!student) return res.status(404).json({ message: 'Siswa tidak ditemukan atau bukan siswa yang Anda ampu.' });
  const grade = await prisma.behaviorGrade.upsert({
    where: { studentId },
    update: { sikap, karakter, kelakuan, p5, kedisiplinan, catatan },
    create: { studentId, sikap, karakter, kelakuan, p5, kedisiplinan, catatan }
  });
  res.json({ grade });
}
