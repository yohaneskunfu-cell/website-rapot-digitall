import { z } from 'zod';
import { prisma } from '../db.js';
import { calculateGrade, calculateSubjectGrade } from '../services/grades.js';
import { studentAccessWhere } from '../services/access.js';

const gradeSchema = z.object({
  studentId: z.string().min(1),
  subjectId: z.string().min(1).optional(),
  tugas: z.coerce.number(),
  uts: z.coerce.number(),
  remedi: z.coerce.number().optional(),
  uas: z.coerce.number().optional(),
  praktik: z.coerce.number().optional(),
});

const ADMIN_ROLES = ['ADMIN'];

async function resolveSubject(req, subjectId) {
  const subject = await prisma.subject.findUnique({ where: { id: subjectId }, include: { class: true } });
  if (!subject) {
    const error = new Error('Mapel tidak ditemukan.');
    error.status = 404;
    throw error;
  }
  const isAdmin = ADMIN_ROLES.includes(req.user.role);
  const isOwner = subject.teacherId === req.user.id;
  const isWali = req.user.role === 'WALI_KELAS' && subject.class.waliId === req.user.id;
  if (!isAdmin && !isOwner && !isWali) {
    const error = new Error('Mapel ini bukan mapel yang Anda ampu.');
    error.status = 403;
    throw error;
  }
  return subject;
}

export async function listSubjects(req, res) {
  try {
    const subjects = await prisma.subject.findMany({
      where: req.user.role === 'ADMIN' ? {} : { teacherId: req.user.id },
      include: {
        class: { select: { id: true, name: true, semester: true } },
        _count: { select: { grades: true } },
      },
      orderBy: [{ class: { name: 'asc' } }, { name: 'asc' }],
    });
    res.json({ subjects });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Gagal memuat daftar mapel.' });
  }
}

export async function listGrades(req, res) {
  try {
    const subjectId = req.query.subjectId;
    if (subjectId) {
      const subject = await resolveSubject(req, String(subjectId));
      const students = await prisma.student.findMany({
        where: { classId: subject.classId },
        include: {
          class: { select: { name: true } },
          subjectGrades: { where: { subjectId: subject.id } },
        },
        orderBy: { name: 'asc' },
      });
      return res.json({
        subject,
        students: students.map((student) => ({
          ...student,
          subjectGrade: student.subjectGrades[0] || null,
          subjectGrades: undefined,
        })),
      });
    }

    const students = await prisma.student.findMany({
      where: studentAccessWhere(req.user),
      include: { grade: true, class: { select: { name: true } } },
      orderBy: { name: 'asc' },
    });
    res.json({ students });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message || 'Gagal memuat nilai.' });
  }
}

export async function saveGrade(req, res) {
  const parsed = gradeSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Pilih siswa, mapel, dan isi semua nilai.' });
  const { studentId, subjectId } = parsed.data;

  try {
    if (!subjectId) {
      const student = await prisma.student.findFirst({ where: { id: studentId, ...studentAccessWhere(req.user) } });
      if (!student) return res.status(404).json({ message: 'Siswa tidak ditemukan atau bukan siswa yang Anda ampu.' });
      const data = calculateGrade(parsed.data.tugas, parsed.data.uts, parsed.data.remedi);
      const grade = await prisma.grade.upsert({ where: { studentId: student.id }, create: { studentId: student.id, ...data }, update: data });
      return res.json({ grade });
    }

    const subject = await resolveSubject(req, subjectId);
    const student = await prisma.student.findFirst({ where: { id: studentId, classId: subject.classId } });
    if (!student) return res.status(404).json({ message: 'Siswa tidak ditemukan di kelas mapel ini.' });

    const result = calculateSubjectGrade(
      { tugas: parsed.data.tugas, uts: parsed.data.uts, uas: parsed.data.uas, praktik: parsed.data.praktik, remedial: parsed.data.remedi },
      subject
    );
    const data = {
      tugas: result.tugas,
      uts: result.uts,
      uas: result.uas,
      praktik: result.praktik,
      remedial: result.remedial,
      average: result.average,
      finalScore: result.finalScore,
      isFinished: result.isFinished,
      remedialNote: result.remedialApplied ? `Remedial mengganti komponen: ${result.replacedComponent}` : null,
    };
    const grade = await prisma.subjectGrade.upsert({
      where: { studentId_subjectId: { studentId: student.id, subjectId: subject.id } },
      create: { studentId: student.id, subjectId: subject.id, ...data },
      update: data,
    });
    res.json({ grade: { ...grade, ...result } });
  } catch (error) {
    res.status(error.status || 400).json({ message: error.message });
  }
}
