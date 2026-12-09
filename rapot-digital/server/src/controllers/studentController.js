import { z } from 'zod';
import { prisma } from '../db.js';
import { classAccessWhere, studentAccessWhere } from '../services/access.js';

const studentSchema = z.object({
  classId: z.string().min(1), name: z.string().trim().min(2), age: z.coerce.number().int().min(5).max(100),
  region: z.string().trim().min(1), hobby: z.string().trim().min(1), status: z.enum(['Aktif', 'Tidak Aktif']).default('Aktif'),
  parentName: z.string().optional().nullable(), parentPhone: z.string().optional().nullable()
});
const include = { class: { select: { id: true, name: true, semester: true } }, grade: true };
async function accessibleClass(classId, user) {
  return prisma.class.findFirst({ where: { id: classId, ...classAccessWhere(user) } });
}
export async function listStudents(req, res) {
  const students = await prisma.student.findMany({ where: studentAccessWhere(req.user), include, orderBy: { name: 'asc' } });
  res.json({ students });
}
export async function createStudent(req, res) {
  const parsed = studentSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Data siswa tidak valid.' });
  const cls = await accessibleClass(parsed.data.classId, req.user);
  if (!cls) return res.status(403).json({ message: 'Kelas tidak ditemukan atau bukan kelas yang Anda ampu.' });
  const student = await prisma.student.create({ data: { ...parsed.data, teacherId: cls.teacherId }, include });
  res.status(201).json({ student });
}
export async function updateStudent(req, res) {
  const parsed = studentSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Data siswa tidak valid.' });
  const existing = await prisma.student.findFirst({ where: { id: req.params.id, ...studentAccessWhere(req.user) } });
  if (!existing) return res.status(404).json({ message: 'Siswa tidak ditemukan.' });
  const cls = await accessibleClass(parsed.data.classId, req.user);
  if (!cls) return res.status(403).json({ message: 'Kelas tidak ditemukan atau bukan kelas yang Anda ampu.' });
  const student = await prisma.student.update({ where: { id: existing.id }, data: { ...parsed.data, teacherId: cls.teacherId }, include });
  res.json({ student });
}
export async function deleteStudent(req, res) {
  const existing = await prisma.student.findFirst({ where: { id: req.params.id, ...studentAccessWhere(req.user) } });
  if (!existing) return res.status(404).json({ message: 'Siswa tidak ditemukan.' });
  await prisma.student.delete({ where: { id: existing.id } });
  res.json({ message: 'Data siswa berhasil dihapus.' });
}
