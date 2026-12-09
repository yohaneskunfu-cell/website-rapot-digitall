import { prisma } from '../db.js';
import { attendanceSummary, recommendPromotion, round2 } from '../services/promotion.js';

const ATTENDANCE_STATUS = ['HADIR', 'SAKIT', 'IZIN', 'ALPA', 'BOLOS'];
const PREDICATES = ['A', 'B', 'C', 'D'];

function canManage(req) {
  return req.user.role === 'WALI_KELAS' || req.user.role === 'ADMIN' || req.user.username === 'pak kuri';
}

async function accessibleClass(req, classId) {
  if (!canManage(req)) {
    const error = new Error('Akses wali kelas diperlukan.');
    error.status = 403;
    throw error;
  }
  const where = { id: classId };
  if (req.user.role !== 'ADMIN') where.waliId = req.user.id;
  const schoolClass = await prisma.class.findFirst({ where, include: { teacher: { select: { name: true } } } });
  if (!schoolClass) {
    const error = new Error('Kelas tidak ditemukan atau bukan kelas binaan Anda.');
    error.status = 404;
    throw error;
  }
  return schoolClass;
}

async function findStudent(req, studentId) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: { class: true },
  });
  if (!student || !canManage(req)) {
    const error = new Error('Siswa tidak ditemukan.');
    error.status = 404;
    throw error;
  }
  if (req.user.role !== 'ADMIN' && student.class.waliId !== req.user.id) {
    const error = new Error('Siswa bukan kelas binaan Anda.');
    error.status = 403;
    throw error;
  }
  return student;
}

async function loadRecapStudents(classId, semester) {
  return prisma.student.findMany({
    where: { classId },
    include: {
      class: { select: { name: true, semester: true } },
      subjectGrades: { include: { subject: true }, orderBy: { subject: { name: 'asc' } } },
      attendances: { orderBy: { date: 'desc' } },
      extracurriculars: { include: { extracurricular: true } },
      behaviorGrade: true,
      promotionRecords: { where: { semester } },
    },
    orderBy: { name: 'asc' },
  });
}

function buildRecap(student, semester) {
  const subjects = student.subjectGrades.map((grade) => ({
    id: grade.id,
    subjectId: grade.subjectId,
    name: grade.subject.name,
    type: grade.subject.type,
    kkm: Number(grade.subject.kkm),
    kktp: Number(grade.subject.kktp),
    tugas: Number(grade.tugas),
    uts: Number(grade.uts),
    uas: Number(grade.uas),
    praktik: grade.praktik === null ? null : Number(grade.praktik),
    remedial: grade.remedial === null ? null : Number(grade.remedial),
    average: Number(grade.average),
    finalScore: Number(grade.finalScore),
    isFinished: grade.isFinished,
    remedialNote: grade.remedialNote,
  }));
  const unfinishedCount = subjects.filter((item) => !item.isFinished).length;
  const attendance = attendanceSummary(student.attendances);
  const ekskulComplete = student.extracurriculars.length > 0 && student.extracurriculars.every((item) => item.predicate);
  const bg = student.behaviorGrade;
  const sikapComplete = Boolean(bg?.sikap && bg?.karakter && bg?.kelakuan && bg?.p5 && bg?.kedisiplinan);
  const { recommendation, checks } = recommendPromotion({
    unfinishedCount,
    alpaCount: attendance.counts.ALPA + attendance.counts.BOLOS,
    attendancePercent: attendance.percent,
    ekskulComplete,
    sikapComplete,
  });
  const saved = student.promotionRecords[0];

  return {
    id: student.id,
    name: student.name,
    status: student.status,
    className: student.class.name,
    subjects,
    unfinishedCount,
    attendance,
    extracurriculars: student.extracurriculars.map((item) => ({
      id: item.id,
      name: item.extracurricular.name,
      predicate: item.predicate,
      note: item.note,
    })),
    ekskulComplete,
    behavior: bg
      ? { sikap: bg.sikap, karakter: bg.karakter, kelakuan: bg.kelakuan, p5: bg.p5, kedisiplinan: bg.kedisiplinan, catatan: bg.catatan }
      : null,
    sikapComplete,
    checks,
    recommendation: saved?.recommendation || recommendation,
    plenoNote: saved?.plenoNote || '',
    decidedAt: saved?.decidedAt || null,
  };
}

export async function listWaliClasses(req, res) {
  try {
    if (!canManage(req)) return res.status(403).json({ message: 'Akses wali kelas diperlukan.' });
    const where = req.user.role === 'ADMIN' ? {} : { waliId: req.user.id };
    const classes = await prisma.class.findMany({
      where,
      include: { _count: { select: { students: true } } },
      orderBy: { name: 'asc' },
    });
    res.json({ classes });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
}

export async function listWaliRecap(req, res) {
  try {
    const classes = await prisma.class.findMany({
      where: req.user.role === 'ADMIN' ? {} : { waliId: req.user.id },
      orderBy: { name: 'asc' },
    });
    if (!classes.length) return res.json({ classes: [], schoolClass: null, students: [], semester: '' });
    const classId = req.query.classId ? String(req.query.classId) : classes[0].id;
    const schoolClass = await accessibleClass(req, classId);
    const semester = schoolClass.semester;
    const students = await loadRecapStudents(classId, semester);
    const recaps = students.map((student) => buildRecap(student, semester));
    res.json({
      classes: classes.map((item) => ({ id: item.id, name: item.name, semester: item.semester })),
      schoolClass,
      semester,
      students: recaps,
      summary: {
        totalStudents: recaps.length,
        needsAttention: recaps.filter((item) => item.recommendation !== 'MEMENUHI SYARAT').length,
        totalUnfinished: recaps.reduce((sum, item) => sum + item.unfinishedCount, 0),
        totalAlpa: recaps.reduce((sum, item) => sum + item.attendance.counts.ALPA, 0),
      },
    });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
}

export async function listWaliOptions(req, res) {
  try {
    const extracurriculars = await prisma.extracurricular.findMany({ orderBy: { name: 'asc' } });
    res.json({ extracurriculars, attendanceStatus: ATTENDANCE_STATUS, predicates: PREDICATES });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
}

export async function saveAttendance(req, res) {
  try {
    const raw = req.body?.records || (req.body?.studentId ? [req.body] : []);
    if (!Array.isArray(raw) || !raw.length) return res.status(400).json({ message: 'Data kehadiran kosong.' });
    const data = [];
    for (const item of raw) {
      if (!item.studentId || !item.date || !ATTENDANCE_STATUS.includes(item.status)) {
        const error = new Error('Format kehadiran tidak valid.');
        error.status = 400;
        throw error;
      }
      await findStudent(req, item.studentId);
      const date = new Date(`${String(item.date).slice(0, 10)}T00:00:00.000Z`);
      if (Number.isNaN(date.getTime())) {
        const error = new Error('Tanggal kehadiran tidak valid.');
        error.status = 400;
        throw error;
      }
      data.push({
        studentId: item.studentId,
        date,
        status: item.status,
        note: item.note || null,
      });
    }
    await prisma.$transaction(
      data.map((item) => prisma.attendance.upsert({
        where: { studentId_date: { studentId: item.studentId, date: item.date } },
        create: item,
        update: { status: item.status, note: item.note },
      }))
    );
    res.json({ ok: true, saved: data.length });
  } catch (error) {
    res.status(error.status || 400).json({ message: error.message });
  }
}

export async function saveExtracurricular(req, res) {
  try {
    const { studentId, extracurricularId, predicate, note } = req.body || {};
    if (!studentId || !extracurricularId || !PREDICATES.includes(predicate)) {
      return res.status(400).json({ message: 'Pilih siswa, ekstrakurikuler, dan predikat.' });
    }
    await findStudent(req, studentId);
    const grade = await prisma.studentExtracurricular.upsert({
      where: { studentId_extracurricularId: { studentId, extracurricularId } },
      create: { studentId, extracurricularId, predicate, note: note || null },
      update: { predicate, note: note || null },
    });
    res.json({ grade });
  } catch (error) {
    res.status(error.status || 400).json({ message: error.message });
  }
}

export async function saveBehavior(req, res) {
  try {
    const { studentId, sikap, karakter, kelakuan, p5, kedisiplinan, catatan } = req.body || {};
    if (!studentId) return res.status(400).json({ message: 'studentId wajib.' });
    await findStudent(req, studentId);
    const grade = await prisma.behaviorGrade.upsert({
      where: { studentId },
      create: { studentId, sikap, karakter, kelakuan, p5, kedisiplinan, catatan },
      update: { sikap, karakter, kelakuan, p5, kedisiplinan, catatan },
    });
    res.json({ grade });
  } catch (error) {
    res.status(error.status || 400).json({ message: error.message });
  }
}

export async function savePromotion(req, res) {
  try {
    const { studentId, semester, plenoNote, decision } = req.body || {};
    if (!studentId) return res.status(400).json({ message: 'studentId wajib.' });
    const student = await findStudent(req, studentId);
    const activeSemester = semester || student.class.semester;
    const [loaded] = await loadRecapStudents(student.classId, activeSemester).then((items) =>
      items.filter((item) => item.id === studentId)
    );
    if (!loaded) return res.status(404).json({ message: 'Siswa tidak ditemukan.' });
    const recap = buildRecap(loaded, activeSemester);
    const record = await prisma.promotionRecord.upsert({
      where: { studentId_semester: { studentId, semester: activeSemester } },
      create: {
        studentId,
        semester: activeSemester,
        unfinishedCount: recap.unfinishedCount,
        alpaCount: recap.attendance.counts.ALPA + recap.attendance.counts.BOLOS,
        attendancePercent: round2(recap.attendance.percent),
        ekskulComplete: recap.ekskulComplete,
        sikapComplete: recap.sikapComplete,
        recommendation: decision || recap.recommendation,
        plenoNote: plenoNote || null,
        decidedBy: decision ? req.user.id : null,
        decidedAt: decision ? new Date() : null,
      },
      update: {
        unfinishedCount: recap.unfinishedCount,
        alpaCount: recap.attendance.counts.ALPA + recap.attendance.counts.BOLOS,
        attendancePercent: round2(recap.attendance.percent),
        ekskulComplete: recap.ekskulComplete,
        sikapComplete: recap.sikapComplete,
        recommendation: decision || recap.recommendation,
        plenoNote: plenoNote || null,
        decidedBy: decision ? req.user.id : null,
        decidedAt: decision ? new Date() : null,
      },
    });
    res.json({ record, recommendation: recap.recommendation, checks: recap.checks });
  } catch (error) {
    res.status(error.status || 400).json({ message: error.message });
  }
}
