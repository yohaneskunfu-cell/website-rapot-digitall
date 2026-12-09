// Aturan rekomendasi awal. Sesuaikan dengan kebijakan sekolah di sini.
export const PROMOTION_RULES = {
  maxUnfinishedSubjects: 2,
  maxAlpa: 3,
  minAttendancePercent: 90,
  requireExtracurricular: true,
  requireSikapLengkap: true,
};

export function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function attendanceSummary(attendances = []) {
  const counts = { HADIR: 0, SAKIT: 0, IZIN: 0, ALPA: 0, BOLOS: 0 };
  attendances.forEach((item) => {
    if (counts[item.status] !== undefined) counts[item.status] += 1;
  });
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  return {
    counts,
    total,
    percent: total ? round2(((total - counts.ALPA - counts.BOLOS) / total) * 100) : 100,
    complete: total > 0,
  };
}

export function recommendPromotion(data) {
  const rules = PROMOTION_RULES;
  const checks = {
    subjects: data.unfinishedCount <= rules.maxUnfinishedSubjects,
    alpa: data.alpaCount <= rules.maxAlpa,
    attendance: data.attendancePercent >= rules.minAttendancePercent,
    ekskul: !rules.requireExtracurricular || data.ekskulComplete,
    sikap: !rules.requireSikapLengkap || data.sikapComplete,
  };
  const passed = Object.values(checks).every(Boolean);
  if (passed) return { recommendation: 'MEMENUHI SYARAT', checks };

  const nearPass =
    data.unfinishedCount <= rules.maxUnfinishedSubjects + 1 &&
    data.alpaCount <= rules.maxAlpa + 2 &&
    data.attendancePercent >= rules.minAttendancePercent - 5;
  return {
    recommendation: nearPass ? 'PERLU PERTIMBANGAN PLENO' : 'BELUM MEMENUHI SYARAT',
    checks,
  };
}
