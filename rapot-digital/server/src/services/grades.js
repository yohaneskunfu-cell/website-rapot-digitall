// Opsi bobot bawaan. Ubah angka di sini bila kebijakan sekolah berubah.
export const WEIGHT_PRESETS = {
  UMUM: { tugas: 20, uts: 30, uas: 50, praktik: 0 },
  PRODUKTIF: { tugas: 15, uts: 25, uas: 30, praktik: 30 },
};

// Mode remedial:
// - REPLACE_LOWEST: remedial mengganti komponen terendah yang masih di bawah KKTP.
// - REPLACE_ALL: remedial mengganti semua komponen di bawah KKTP.
// Nilai tidak akan pernah diturunkan oleh remedial (memakai Math.max).
export const REMEDIAL_MODE = 'REPLACE_LOWEST';

export function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function score(name, value, required) {
  if (value === undefined || value === null || value === '') {
    if (required) {
      const error = new Error(`Nilai ${name} wajib diisi.`);
      error.status = 400;
      throw error;
    }
    return null;
  }
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || number > 100) {
    const error = new Error(`Nilai ${name} harus berupa angka 0 sampai 100.`);
    error.status = 400;
    throw error;
  }
  return round2(number);
}

function resolveWeights(subject) {
  const preset = subject?.type === 'PRODUKTIF' ? WEIGHT_PRESETS.PRODUKTIF : WEIGHT_PRESETS.UMUM;
  const weights = {
    tugas: Number(subject?.weightTugas ?? preset.tugas),
    uts: Number(subject?.weightUts ?? preset.uts),
    uas: Number(subject?.weightUas ?? preset.uas),
    praktik: Number(subject?.weightPraktik ?? preset.praktik),
  };
  const total = Object.values(weights).reduce((sum, value) => sum + value, 0);
  if (total !== 100) {
    const error = new Error(`Total bobot mapel harus 100%, saat ini ${total}%.`);
    error.status = 400;
    throw error;
  }
  return weights;
}

function weightedScore(values, weights) {
  return round2(
    Object.keys(weights).reduce((sum, key) => sum + (values[key] || 0) * weights[key] / 100, 0)
  );
}

export function calculateSubjectGrade(input, subject) {
  const weights = resolveWeights(subject);
  const kkm = Number(subject?.kkm) || 75;
  const kktp = Number(subject?.kktp) || kkm;

  const values = {
    tugas: score('Tugas', input.tugas, true),
    uts: score('UTS', input.uts, true),
    uas: score('UAS/SAS', input.uas, true),
    praktik: score('Praktik/Proyek', input.praktik, weights.praktik > 0),
  };
  const remedial = score('Remedial', input.remedial, false);

  const average = weightedScore(values, weights);
  let finalValues = { ...values };
  let remedialApplied = false;
  let replacedComponent = null;

  if (remedial !== null) {
    const candidates = Object.keys(weights)
      .filter((key) => weights[key] > 0 && values[key] !== null && values[key] < kktp)
      .sort((a, b) => values[a] - values[b]);

    if (candidates.length) {
      const targets = REMEDIAL_MODE === 'REPLACE_ALL' ? candidates : candidates.slice(0, 1);
      targets.forEach((key) => {
        finalValues[key] = round2(Math.max(values[key], remedial));
      });
      replacedComponent = targets.join(', ');
      remedialApplied = true;
    }
  }

  const finalScore = weightedScore(finalValues, weights);
  return {
    tugas: values.tugas,
    uts: values.uts,
    uas: values.uas,
    praktik: values.praktik,
    remedial,
    average,
    finalScore,
    isFinished: finalScore >= kktp,
    remedialApplied,
    replacedComponent,
    kkm,
    kktp,
  };
}

// Dipertahankan untuk endpoint lama sampai seluruh halaman beralih ke nilai per mapel.
export function calculateGrade(tugas, uts, remedi) {
  const values = [tugas, uts, remedi].map(Number);
  if (values.some((n) => !Number.isFinite(n) || n < 0 || n > 100)) {
    const error = new Error('Semua nilai harus berupa angka dari 0 sampai 100.');
    error.status = 400;
    throw error;
  }
  const average = Math.round(((values[0] + values[1] + values[2]) / 3) * 100) / 100;
  const kkm = Number(process.env.KKM || 75);
  return { tugas: values[0], uts: values[1], remedi: values[2], average, isFinished: average >= kkm };
}
