const STOPWORDS = new Set([
  "di",
  "ke",
  "dari",
  "yang",
  "dan",
  "atau",
  "ini",
  "itu",
  "ada",
  "pada",
  "untuk",
  "dengan",
  "sudah",
  "belum",
  "tidak",
  "gak",
  "ga",
  "yg",
  "jg",
  "juga",
  "tolong",
  "mohon",
  "ruang",
  "ruangan",
  "kelas",
  "gedung",
  "lantai",
  "rusak",
  "kendala",
  "masalah",
]);

// Barang yang biasanya berjumlah banyak unit dalam satu ruangan
export const BARANG_MULTI_UNIT = new Set([
  "Kursi",
  "Meja",
  "Komputer",
  "Lampu",
  "Stop Kontak",
  "Jendela",
  "Lainnya",
]);

export function normalisasiTeks(nilai) {
  return String(nilai || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function tokenisasiDeskripsi(teks) {
  const bersih = String(teks || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ");
  const tokens = bersih
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
  return new Set(tokens);
}

export function hitungKemiripanTeks(teksA, teksB) {
  const normA = normalisasiTeks(teksA);
  const normB = normalisasiTeks(teksB);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  const setA = tokenisasiDeskripsi(normA);
  const setB = tokenisasiDeskripsi(normB);
  if (setA.size === 0 || setB.size === 0) return 0;

  let irisan = 0;
  for (const token of setA) {
    if (setB.has(token)) irisan += 1;
  }
  const gabungan = setA.size + setB.size - irisan;
  return gabungan === 0 ? 0 : irisan / gabungan;
}

export function isLaporanAktif(report) {
  if (!report) return false;
  if (report.status !== "Selesai") return true;
  return report.verifikasiPelapor?.status === "menunggu";
}

function getJenisKunci(report) {
  return normalisasiTeks(report?.jenisBarang || report?.kategori);
}

/**
 * Mencari laporan aktif yang sama/serupa berdasarkan gedung, ruangan, jenis barang,
 * dan (untuk barang multi-unit) kemiripan deskripsi kerusakan.
 */
export function cariLaporanDuplikat(reports = [], kandidat = {}) {
  const targetGedung = normalisasiTeks(kandidat.gedung);
  const targetRuangan = normalisasiTeks(kandidat.ruangan);
  const targetJenis = getJenisKunci(kandidat);

  if (!targetGedung || !targetRuangan || !targetJenis) {
    return { exactMatch: null, relatedActive: [] };
  }

  const sameLocationAndItem = reports.filter((r) => {
    if (!isLaporanAktif(r)) return false;
    return (
      normalisasiTeks(r.gedung) === targetGedung &&
      normalisasiTeks(r.ruangan) === targetRuangan &&
      getJenisKunci(r) === targetJenis
    );
  });

  if (sameLocationAndItem.length === 0) {
    return { exactMatch: null, relatedActive: [] };
  }

  const namaJenisRaw = String(kandidat.jenisBarang || kandidat.kategori || "").trim();
  const isMultiUnit = BARANG_MULTI_UNIT.has(namaJenisRaw);

  if (!isMultiUnit) {
    return {
      exactMatch: sameLocationAndItem[0],
      relatedActive: sameLocationAndItem,
    };
  }

  const descKandidat = normalisasiTeks(kandidat.deskripsi);
  if (!descKandidat) {
    return {
      exactMatch: null,
      relatedActive: sameLocationAndItem,
    };
  }

  let bestMatch = null;
  let bestScore = 0;
  for (const r of sameLocationAndItem) {
    const score = hitungKemiripanTeks(descKandidat, r.deskripsi);
    if (score >= 0.45 && score > bestScore) {
      bestScore = score;
      bestMatch = r;
    }
  }

  return {
    exactMatch: bestMatch,
    relatedActive: sameLocationAndItem,
  };
}
