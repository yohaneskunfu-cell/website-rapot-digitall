import { prisma } from '../db.js';
import bcrypt from 'bcryptjs';

const ROLES = ['GURU_PRODUKTIF', 'GURU_PEMBELAJARAN', 'WALI_KELAS', 'TEACHER', 'ADMIN'];
const DEFAULT_TEACHER_ROLE = 'GURU_PRODUKTIF';

function ensureAdmin(req, res) {
  if (req.user?.role !== 'ADMIN') {
    res.status(403).json({ message: 'Akses admin diperlukan.' });
    return false;
  }
  return true;
}

async function resolveClassIds(rawClassIds) {
  if (rawClassIds === undefined) return { classIds: null };
  if (!Array.isArray(rawClassIds)) return { error: 'classIds harus berupa array.' };
  const classIds = [...new Set(rawClassIds.filter(id => typeof id === 'string' && id.trim()).map(id => id.trim()))];
  if (classIds.length) {
    const found = await prisma.class.findMany({ where: { id: { in: classIds } }, select: { id: true } });
    if (found.length !== classIds.length) return { error: 'Ada kelas yang tidak ditemukan.' };
  }
  return { classIds };
}

export async function listUsers(req, res) {
  if (!ensureAdmin(req, res)) return;
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true, name: true, username: true, email: true, role: true, isActive: true,
      subject: true, school: true, createdAt: true,
      _count: { select: { taughtClasses: true, classes: true, students: true } },
    },
  });
  res.json({ users });
}

export async function listAllClasses(req, res) {
  if (!ensureAdmin(req, res)) return;
  const classes = await prisma.class.findMany({
    orderBy: { name: 'asc' },
    select: {
      id: true, name: true, semester: true, waliId: true,
      teacher: { select: { id: true, name: true } },
      wali: { select: { id: true, name: true } },
      _count: { select: { students: true } },
    },
  });
  res.json({ classes });
}

export async function createUser(req, res) {
  if (!ensureAdmin(req, res)) return;
  const { name, username, email, password, role, subject, school, isActive } = req.body || {};
  const cleanName = String(name || '').trim();
  const cleanUsername = String(username || '').trim();
  if (!cleanName || !cleanUsername || !password) return res.status(400).json({ message: 'Nama, username, dan password wajib.' });
  const nextRole = role || DEFAULT_TEACHER_ROLE;
  if (!ROLES.includes(nextRole)) return res.status(400).json({ message: 'Role tidak valid.' });
  const { classIds, error } = await resolveClassIds(req.body?.classIds);
  if (error) return res.status(400).json({ message: error });
  const hashed = await bcrypt.hash(password, 12);
  try {
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name: cleanName,
          username: cleanUsername,
          email: email ? String(email).trim() || null : null,
          password: hashed,
          role: nextRole,
          subject: subject || 'Guru',
          school: school || 'SMK Bagimu Negeriku',
          isActive: isActive !== false,
        },
      });
      if (classIds?.length) {
        await tx.teacherClass.createMany({
          data: classIds.map(classId => ({ teacherId: created.id, classId })),
          skipDuplicates: true,
        });
      }
      return created;
    });
    res.status(201).json({ user });
  } catch (err) {
    if (err?.code === 'P2002') return res.status(400).json({ message: 'Username atau email sudah digunakan.' });
    throw err;
  }
}

export async function updateUser(req, res) {
  if (!ensureAdmin(req, res)) return;
  const { id } = req.params;
  const { name, username, email, password, role, subject, school, isActive } = req.body || {};
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) return res.status(404).json({ message: 'User tidak ditemukan.' });
  if (name !== undefined && !String(name).trim()) return res.status(400).json({ message: 'Nama tidak boleh kosong.' });
  if (username !== undefined && !String(username).trim()) return res.status(400).json({ message: 'Username tidak boleh kosong.' });
  if (role !== undefined && !ROLES.includes(role)) return res.status(400).json({ message: 'Role tidak valid.' });
  if (id === req.user.id) {
    if (isActive === false) return res.status(400).json({ message: 'Tidak dapat menonaktifkan akun sendiri.' });
    if (role !== undefined && role !== target.role) return res.status(400).json({ message: 'Tidak dapat mengubah role akun sendiri.' });
  }
  if (target.username === 'admin.rapot') {
    if (isActive === false) return res.status(400).json({ message: 'Akun admin utama tidak dapat dinonaktifkan.' });
    if (role !== undefined && role !== 'ADMIN') return res.status(400).json({ message: 'Role akun admin utama tidak dapat diubah.' });
  }
  const { classIds, error } = await resolveClassIds(req.body?.classIds);
  if (error) return res.status(400).json({ message: error });
  const data = {};
  if (name !== undefined) data.name = String(name).trim();
  if (username !== undefined) data.username = String(username).trim();
  if (email !== undefined) data.email = email ? String(email).trim() || null : null;
  if (role !== undefined) data.role = role;
  if (subject !== undefined) data.subject = subject;
  if (school !== undefined) data.school = school;
  if (isActive !== undefined) data.isActive = isActive;
  if (password) data.password = await bcrypt.hash(password, 12);
  try {
    const user = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({ where: { id }, data });
      if (classIds !== null) {
        await tx.teacherClass.deleteMany({ where: { teacherId: id } });
        if (classIds.length) {
          await tx.teacherClass.createMany({
            data: classIds.map(classId => ({ teacherId: id, classId })),
            skipDuplicates: true,
          });
        }
      }
      return updated;
    });
    res.json({ user });
  } catch (err) {
    if (err?.code === 'P2002') return res.status(400).json({ message: 'Username atau email sudah digunakan.' });
    throw err;
  }
}

export async function deleteUser(req, res) {
  if (!ensureAdmin(req, res)) return;
  const { id } = req.params;
  if (id === req.user.id) return res.status(400).json({ message: 'Tidak dapat menghapus akun sendiri.' });
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) return res.status(404).json({ message: 'User tidak ditemukan.' });
  if (target.username === 'admin.rapot') return res.status(400).json({ message: 'Akun admin utama tidak dapat dihapus.' });

  const [ownedClasses, ownedStudents, assignments] = await Promise.all([
    prisma.class.count({ where: { teacherId: id } }),
    prisma.student.count({ where: { class: { teacherId: id } } }),
    prisma.teacherClass.count({ where: { teacherId: id } }),
  ]);

  await prisma.$transaction([
    prisma.teacherClass.deleteMany({ where: { teacherId: id } }),
    prisma.class.deleteMany({ where: { teacherId: id } }),
    prisma.user.delete({ where: { id } }),
  ]);
  res.json({ ok: true, deletedClasses: ownedClasses, deletedStudents: ownedStudents, releasedAssignments: assignments });
}

export async function listUserClasses(req, res) {
  if (!ensureAdmin(req, res)) return;
  const { id } = req.params;
  const classes = await prisma.class.findMany({ orderBy: { name: 'asc' } });
  const taught = await prisma.teacherClass.findMany({ where: { teacherId: id }, select: { classId: true } });
  const taughtIds = new Set(taught.map(t => t.classId));
  res.json({ classes: classes.map(c => ({ ...c, selected: taughtIds.has(c.id) })) });
}

export async function saveUserClasses(req, res) {
  if (!ensureAdmin(req, res)) return;
  const { id } = req.params;
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) return res.status(404).json({ message: 'User tidak ditemukan.' });
  if (!Array.isArray(req.body?.classIds)) return res.status(400).json({ message: 'classIds harus array.' });
  const { classIds, error } = await resolveClassIds(req.body.classIds);
  if (error) return res.status(400).json({ message: error });
  const operations = [prisma.teacherClass.deleteMany({ where: { teacherId: id } })];
  if (classIds.length) {
    operations.push(prisma.teacherClass.createMany({ data: classIds.map(classId => ({ teacherId: id, classId })), skipDuplicates: true }));
  }
  await prisma.$transaction(operations);
  res.json({ ok: true });
}
export async function listSubjectsAdmin(req, res) {
  if (!ensureAdmin(req, res)) return;
  const subjects = await prisma.subject.findMany({
    include: { class: { select: { id: true, name: true } }, teacher: { select: { id: true, name: true } }, _count: { select: { grades: true } } },
    orderBy: [{ class: { name: 'asc' } }, { name: 'asc' }],
  });
  res.json({ subjects });
}

export async function upsertSubjectAdmin(req, res) {
  if (!ensureAdmin(req, res)) return;
  const { id } = req.params;
  const { name, type, kkm, kktp, weightTugas, weightUts, weightUas, weightPraktik, classId, teacherId } = req.body || {};
  const data = {};
  if (name !== undefined) data.name = String(name).trim();
  if (type !== undefined) data.type = String(type).toUpperCase() === 'PRODUKTIF' ? 'PRODUKTIF' : 'UMUM';
  if (kkm !== undefined) data.kkm = Number(kkm) || 75;
  if (kktp !== undefined) data.kktp = Number(kktp) || data.kkm || 75;
  if (weightTugas !== undefined) data.weightTugas = Number(weightTugas) || 0;
  if (weightUts !== undefined) data.weightUts = Number(weightUts) || 0;
  if (weightUas !== undefined) data.weightUas = Number(weightUas) || 0;
  if (weightPraktik !== undefined) data.weightPraktik = Number(weightPraktik) || 0;
  if (classId !== undefined) data.classId = classId;
  if (teacherId !== undefined) data.teacherId = teacherId;
  const weights = ['weightTugas','weightUts','weightUas','weightPraktik'];
  if (weights.some((k) => data[k] !== undefined)) {
    const current = id ? await prisma.subject.findUnique({ where: { id } }) : null;
    const total = (data.weightTugas ?? current?.weightTugas ?? 0) + (data.weightUts ?? current?.weightUts ?? 0) + (data.weightUas ?? current?.weightUas ?? 0) + (data.weightPraktik ?? current?.weightPraktik ?? 0);
    if (total !== 100) return res.status(400).json({ message: `Total bobot harus 100%, saat ini ${total}%.` });
  }
  try {
    const subject = id
      ? await prisma.subject.update({ where: { id }, data })
      : await prisma.subject.create({ data: { ...data, kkm: data.kkm ?? 75, kktp: data.kktp ?? data.kkm ?? 75 } });
    res.json({ subject });
  } catch (err) {
    if (err?.code === 'P2002') return res.status(400).json({ message: 'Mapel ini sudah ada untuk guru dan kelas tersebut.' });
    if (err?.code === 'P2025') return res.status(404).json({ message: 'Mapel tidak ditemukan.' });
    throw err;
  }
}

export async function deleteSubjectAdmin(req, res) {
  if (!ensureAdmin(req, res)) return;
  const { id } = req.params;
  try { await prisma.subject.delete({ where: { id } }); res.json({ ok: true }); }
  catch (err) { if (err?.code === 'P2025') return res.status(404).json({ message: 'Mapel tidak ditemukan.' }); throw err; }
}

export async function updateClassWali(req, res) {
  if (!ensureAdmin(req, res)) return;
  const { id } = req.params;
  const { waliId } = req.body || {};
  const schoolClass = await prisma.class.update({ where: { id }, data: { waliId: waliId || null }, include: { wali: { select: { id: true, name: true } } } });
  res.json({ class: schoolClass });
}
