// Guru mengakses kelas yang diampu; wali kelas juga mengakses kelas binaannya.
export function classAccessWhere(user) {
  const id = typeof user === 'string' ? user : user?.id;
  const role = typeof user === 'object' ? user?.role : null;
  if (role === 'ADMIN') return {};
  if (role === 'WALI_KELAS') return { OR: [{ teachers: { some: { teacherId: id } } }, { waliId: id }] };
  return { teachers: { some: { teacherId: id } } };
}

export function studentAccessWhere(user) {
  return { class: classAccessWhere(user) };
}
