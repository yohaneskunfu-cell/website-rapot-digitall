import { prisma } from '../db.js';
import { classAccessWhere } from '../services/access.js';

// SAKIT dipertahankan agar presensi lama dari panel wali kelas tetap kompatibel.
export const ATTENDANCE_STATUS = ['HADIR', 'IZIN', 'ALPA', 'BOLOS', 'SAKIT'];

function httpError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function parseAttendanceDate(value) {
  const key = String(value || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) throw httpError('Tanggal presensi tidak valid.');
  const date = new Date(`${key}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== key) {
    throw httpError('Tanggal presensi tidak valid.');
  }
  return { date, key };
}

async function accessibleClass(req, classId) {
  if (!classId) throw httpError('Pilih kelas terlebih dahulu.');
  const where = req.user.role === 'ADMIN'
    ? { id: classId }
    : { id: classId, ...classAccessWhere(req.user) };
  const schoolClass = await prisma.class.findFirst({
    where,
    select: {
      id: true,
      name: true,
      semester: true,
      _count: { select: { students: true } },
    },
  });
  if (!schoolClass) {
    throw httpError('Kelas tidak ditemukan atau bukan kelas yang Anda ampu.', 404);
  }
  return schoolClass;
}

function countStatuses(records = []) {
  return ATTENDANCE_STATUS.reduce((summary, status) => {
    summary[status] = records.filter((record) => record.status === status).length;
    return summary;
  }, {});
}

export async function listAttendanceClasses(req, res) {
  try {
    const where = req.user.role === 'ADMIN' ? {} : classAccessWhere(req.user);
    const classes = await prisma.class.findMany({
      where,
      select: {
        id: true,
        name: true,
        semester: true,
        _count: { select: { students: true } },
      },
      orderBy: { name: 'asc' },
    });
    res.json({ classes, statuses: ATTENDANCE_STATUS });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
}

export async function getAttendance(req, res) {
  try {
    const schoolClass = await accessibleClass(req, String(req.query.classId || ''));
    const { date, key } = parseAttendanceDate(req.query.date);
    const students = await prisma.student.findMany({
      where: { classId: schoolClass.id },
      select: { id: true, name: true, status: true },
      orderBy: { name: 'asc' },
    });
    const ids = students.map((student) => student.id);
    const records = ids.length
      ? await prisma.attendance.findMany({
        where: { studentId: { in: ids }, date },
        select: { id: true, studentId: true, status: true, note: true },
      })
      : [];
    const byStudent = new Map(records.map((record) => [record.studentId, record]));

    res.json({
      class: schoolClass,
      date: key,
      statuses: ATTENDANCE_STATUS,
      students: students.map((student) => ({
        ...student,
        attendance: byStudent.get(student.id) || null,
      })),
      summary: {
        ...countStatuses(records),
        total: students.length,
        recorded: records.length,
      },
    });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
}

export async function saveAttendance(req, res) {
  try {
    const { classId, date: dateInput, records } = req.body || {};
    const schoolClass = await accessibleClass(req, String(classId || ''));
    const { date, key } = parseAttendanceDate(dateInput);
    if (!Array.isArray(records) || !records.length) {
      throw httpError('Data presensi kosong.');
    }

    const students = await prisma.student.findMany({
      where: { classId: schoolClass.id },
      select: { id: true },
    });
    const allowedStudents = new Set(students.map((student) => student.id));
    const seen = new Set();
    const data = records.map((item) => {
      const studentId = String(item?.studentId || '');
      const status = String(item?.status || '').toUpperCase();
      if (!allowedStudents.has(studentId)) {
        throw httpError('Ada siswa yang tidak berada di kelas ini.');
      }
      if (seen.has(studentId)) throw httpError('Siswa yang sama dikirim lebih dari sekali.');
      if (!ATTENDANCE_STATUS.includes(status)) throw httpError('Status presensi tidak valid.');
      seen.add(studentId);
      return {
        studentId,
        date,
        status,
        note: item?.note ? String(item.note).slice(0, 500) : null,
      };
    });

    await prisma.$transaction(
      data.map((item) => prisma.attendance.upsert({
        where: { studentId_date: { studentId: item.studentId, date: item.date } },
        create: item,
        update: { status: item.status, note: item.note },
      }))
    );

    res.json({
      ok: true,
      saved: data.length,
      date: key,
      class: { id: schoolClass.id, name: schoolClass.name },
      summary: countStatuses(data),
    });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
}
