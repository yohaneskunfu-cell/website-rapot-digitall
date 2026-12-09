import { prisma } from '../db.js';

export async function listAvailableClasses(req, res) {
  const classes = await prisma.class.findMany({ orderBy: { name: 'asc' } });
  const taught = await prisma.teacherClass.findMany({ where: { teacherId: req.user.id }, select: { classId: true } });
  const taughtIds = new Set(taught.map(t => t.classId));
  res.json({ classes: classes.map(c => ({ ...c, selected: taughtIds.has(c.id) })) });
}

export async function saveTaughtClasses(req, res) {
  const { classIds } = req.body || {};
  if (!Array.isArray(classIds)) return res.status(400).json({ message: 'classIds harus array.' });
  await prisma.teacherClass.deleteMany({ where: { teacherId: req.user.id } });
  if (classIds.length) {
    await prisma.teacherClass.createMany({ data: classIds.map(classId => ({ teacherId: req.user.id, classId })), skipDuplicates: true });
  }
  res.json({ ok: true });
}

export async function getTaughtClassIds(teacherId) {
  const rows = await prisma.teacherClass.findMany({ where: { teacherId }, select: { classId: true } });
  return rows.map(r => r.classId);
}
