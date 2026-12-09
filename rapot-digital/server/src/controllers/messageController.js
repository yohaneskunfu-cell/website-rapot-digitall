import { z } from 'zod';
import { prisma } from '../db.js';
import { classAccessWhere, studentAccessWhere } from '../services/access.js';

const schema = z.object({ studentId: z.string().optional(), classId: z.string().optional() }).refine(v => Boolean(v.studentId) !== Boolean(v.classId), { message: 'Pilih satu siswa atau satu kelas.' });
function cleanPhone(value = '') {
  let digits = String(value).replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith('8')) digits = `62${digits}`;
  return digits;
}
function formatGrade(student, kkm) {
  const g = student.grade;
  if (!g) return `Nama siswa: ${student.name}\nNilai: Belum diinput\nStatus: Belum ada nilai`;
  const average = Number(g.average);
  return `Nama siswa: ${student.name}\nKelas: ${student.class.name}\nNilai Tugas: ${Number(g.tugas).toFixed(2)}\nNilai UTS: ${Number(g.uts).toFixed(2)}\nNilai Remedial: ${Number(g.remedi).toFixed(2)}\nRata-rata: ${average.toFixed(2)}\nKKM: ${kkm}\nStatus: ${average >= kkm ? 'Tuntas' : 'Perlu Remedi'}`;
}
function messageFor(student, kkm) {
  return `Yth. Bapak/Ibu Orang Tua/Wali,\n\nBerikut informasi hasil penilaian siswa:\n${formatGrade(student, kkm)}\n\nMohon dampingi proses belajar siswa. Terima kasih.\n\nPesan ini disiapkan melalui Sistem Rapot Digital.`;
}
export async function prepareMessages(req, res) {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Permintaan tidak valid.' });
  const kkm = Number(process.env.KKM || 75);
  let students;
  if (parsed.data.studentId) {
    const student = await prisma.student.findFirst({ where: { id: parsed.data.studentId, ...studentAccessWhere(req.user) }, include: { grade: true, class: true } });
    if (!student) return res.status(404).json({ message: 'Siswa tidak ditemukan.' });
    students = [student];
  } else {
    const cls = await prisma.class.findFirst({ where: { id: parsed.data.classId, ...classAccessWhere(req.user) } });
    if (!cls) return res.status(404).json({ message: 'Kelas tidak ditemukan.' });
    students = await prisma.student.findMany({ where: { classId: cls.id, status: 'Aktif' }, include: { grade: true, class: true }, orderBy: { name: 'asc' } });
  }
  const results = [];
  for (const student of students) {
    const phone = cleanPhone(student.parentPhone || '');
    if (!phone || phone.length < 10) {
      results.push({ studentId: student.id, studentName: student.name, error: 'Nomor WhatsApp orang tua belum valid.' });
      continue;
    }
    const message = messageFor(student, kkm);
    const log = await prisma.messageLog.create({ data: { teacherId: req.user.id, studentId: student.id, studentName: student.name, phone, message, status: 'PREPARED' } });
    results.push({ logId: log.id, studentId: student.id, studentName: student.name, phone, message, whatsappUrl: `https://wa.me/${phone}?text=${encodeURIComponent(message)}`, status: 'PREPARED' });
  }
  res.json({ message: 'Pesan disiapkan. Pesan belum terkirim sampai guru menekan tombol kirim di WhatsApp.', results });
}
export async function listMessageLogs(req, res) {
  const logs = await prisma.messageLog.findMany({ where: { teacherId: req.user.id }, orderBy: { createdAt: 'desc' }, take: 100, select: { id: true, studentName: true, phone: true, status: true, createdAt: true } });
  res.json({ logs });
}
