import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../db.js';

const loginSchema = z.object({ username: z.string().trim().min(1), password: z.string().min(1) });
export async function login(req, res) {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Username dan password wajib diisi.' });
  const user = await prisma.user.findUnique({ where: { username: parsed.data.username } });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.password))) return res.status(401).json({ message: 'Username atau password salah.' });
  if (user.isActive === false) return res.status(403).json({ message: 'Akun dinonaktifkan.' });
  const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '8h' });
  return res.json({ token, user: { id: user.id, name: user.name, username: user.username, role: user.role, subject: user.subject, school: user.school } });
}
export function me(req, res) { return res.json({ user: req.user }); }
