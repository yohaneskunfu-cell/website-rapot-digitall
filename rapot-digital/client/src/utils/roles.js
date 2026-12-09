export const TEACHER_ROLE_OPTIONS = [
  { value: 'GURU_PRODUKTIF', label: 'Guru Produktif' },
  { value: 'GURU_PEMBELAJARAN', label: 'Guru Pembelajaran' },
  { value: 'WALI_KELAS', label: 'Wali Kelas' },
];

export const ROLE_LABELS = {
  GURU_PRODUKTIF: 'Guru Produktif',
  GURU_PEMBELAJARAN: 'Guru Pembelajaran',
  WALI_KELAS: 'Wali Kelas',
  TEACHER: 'Guru (Umum)',
  ADMIN: 'Admin',
};

export function roleLabel(role) {
  return ROLE_LABELS[role] || role || '-';
}
