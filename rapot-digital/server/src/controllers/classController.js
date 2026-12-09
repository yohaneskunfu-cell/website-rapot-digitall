import { prisma } from '../db.js';
import { classAccessWhere } from '../services/access.js';

export async function listClasses(req, res) {
  const classes = await prisma.class.findMany({
    where: classAccessWhere(req.user),
    include: { _count: { select: { students: true } } },
    orderBy: { name: 'asc' }
  });
  res.json({ classes });
}
