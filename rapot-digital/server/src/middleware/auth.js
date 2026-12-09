import jwt from 'jsonwebtoken';
import { prisma } from '../db.js';

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ message: 'Silakan login terlebih dahulu.' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Sesi login tidak valid atau telah berakhir.' });
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, name: true, username: true, role: true, subject: true, school: true, isActive: true } });
  if (!user) return res.status(401).json({ message: 'Sesi tidak valid.' });
  if (!user.isActive) return res.status(403).json({ message: 'Akun dinonaktifkan. Hubungi admin.' });
  req.user = user;
  next();
}
