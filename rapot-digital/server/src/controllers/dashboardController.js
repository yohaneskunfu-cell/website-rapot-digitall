import { prisma } from '../db.js';
import { classAccessWhere } from '../services/access.js';

export async function dashboard(req, res) {
  if (req.user?.role === 'ADMIN') {
    const [users, classes] = await Promise.all([
      prisma.user.findMany({ orderBy: { createdAt: 'desc' }, select: { id: true, name: true, username: true, role: true, isActive: true, createdAt: true, taughtClasses: { select: { class: { select: { id: true, name: true } } } } } }),
      prisma.class.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { students: true, teachers: true } } } })
    ]);
    const teachers = users.filter(u => u.role !== 'ADMIN');
    const totalTeachers = teachers.length;
    const activeTeachers = teachers.filter(u => u.isActive).length;
    const inactiveTeachers = totalTeachers - activeTeachers;
    const totalClasses = classes.length;
    const recentTeachers = teachers.slice(0, 6).map(u => ({ id: u.id, name: u.name, username: u.username, isActive: u.isActive, createdAt: u.createdAt, classes: u.taughtClasses.map(t => t.class.name) }));
    const classDistribution = classes.map(c => ({ id: c.id, name: c.name, teacherCount: c._count.teachers, studentCount: c._count.students }));
    return res.json({ admin: { totalTeachers, activeTeachers, inactiveTeachers, totalClasses, recentTeachers, classDistribution } });
  }

  const classes = await prisma.class.findMany({
    where: classAccessWhere(req.user),
    include: { _count: { select: { students: true } } },
    orderBy: { name: 'asc' }
  });
  const classIds = classes.map(c => c.id);
  const isWali = req.user.role === 'WALI_KELAS' || req.user.username === 'pak kuri';
  const [totalStudents, recentSubjectGrades, unfinishedSubjects, waliSummary] = await Promise.all([
    prisma.student.count({ where: { status: 'Aktif', classId: { in: classIds } } }),
    prisma.subjectGrade.findMany({ where: { student: { classId: { in: classIds } } }, select: { isFinished: true, finalScore: true, updatedAt: true, student: { select: { id: true, name: true, class: { select: { name: true } } } }, subject: { select: { name: true } } }, orderBy: { updatedAt: 'desc' }, take: 8 }),
    prisma.subjectGrade.count({ where: { isFinished: false, student: { classId: { in: classIds } } } }),
    isWali ? prisma.promotionRecord.count({ where: { recommendation: { not: 'MEMENUHI SYARAT' }, student: { class: { waliId: req.user.id } } } }) : Promise.resolve(0),
  ]);
  const finishedStudents = await prisma.student.count({ where: { status: 'Aktif', classId: { in: classIds }, subjectGrades: { some: {} }, NOT: { subjectGrades: { some: { isFinished: false } } } } });
  res.json({
    isWali,
    metrics: { totalStudents, finished: finishedStudents, needsRemedial: Math.max(0, totalStudents - finishedStudents), classCount: classes.length, unfinishedSubjects, waliAlerts: waliSummary },
    classes,
    recentGrades: recentSubjectGrades.map((g) => ({ isFinished: g.isFinished, average: g.finalScore, updatedAt: g.updatedAt, subject: g.subject.name, student: g.student })),
    kkm: Number(process.env.KKM || 75)
  });
}
