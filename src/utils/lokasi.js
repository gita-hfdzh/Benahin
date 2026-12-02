import { BARANG, BATAS_URGENSI, FAKULTAS_LOKASI, URGENSI } from "../constants";

export const DENAH_W = 840;
export const DENAH_H = 360;

export function hitungUrgensi(terdampak) {
  if (terdampak >= BATAS_URGENSI.tinggi) return "Tinggi";
  if (terdampak >= BATAS_URGENSI.sedang) return "Sedang";
  return "Rendah";
}

export function cariBarang(kategori, nama) {
  return (BARANG[kategori] || []).find((b) => b.nama === nama) || null;
}

export function findFakultas(fakultasNama) {
  return (
    FAKULTAS_LOKASI.find((f) => f.nama === fakultasNama) || FAKULTAS_LOKASI[0]
  );
}

export function getGedungByFakultas(fakultasNama) {
  return findFakultas(fakultasNama)?.gedung || [];
}

export function getGedungObj(gedungNama, fakultasNama) {
  if (fakultasNama) {
    const found = getGedungByFakultas(fakultasNama).find(
      (g) => g.nama === gedungNama
    );
    if (found) return found;
  }
  for (const fak of FAKULTAS_LOKASI) {
    const found = fak.gedung.find((g) => g.nama === gedungNama);
    if (found) return found;
  }
  return null;
}

export function getLantaiByGedung(gedungNama, fakultasNama) {
  return getGedungObj(gedungNama, fakultasNama)?.lantai || [];
}

export function getRuanganByLantai(gedungNama, lantaiNomor, fakultasNama) {
  const daftarLantai = getLantaiByGedung(gedungNama, fakultasNama);
  const found =
    daftarLantai.find((l) => Number(l.lantai) === Number(lantaiNomor)) ||
    daftarLantai[0];
  return found ? found.ruangan : [];
}

function normalisasiTeks(nilai) {
  return String(nilai || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function getLokasi(report) {
  const targetGedung = normalisasiTeks(report?.gedung);
  const targetRuang = normalisasiTeks(report?.ruangan);

  for (const fak of FAKULTAS_LOKASI) {
    for (const ged of fak.gedung) {
      if (targetGedung && normalisasiTeks(ged.nama) !== targetGedung) continue;
      for (const lan of ged.lantai) {
        const idx = lan.ruangan.findIndex(
          (r) => normalisasiTeks(r) === targetRuang
        );
        if (idx !== -1) {
          return {
            fakultas: fak.nama,
            gedung: ged.nama,
            lantai: lan.lantai,
            labelLantai: lan.label,
            ruangan: lan.ruangan[idx],
            indexRuang: idx,
            daftarRuangan: lan.ruangan,
          };
        }
      }
    }
  }
  return null;
}

export function getDampak(report) {
  let terdampak = report.terdampak;
  if (typeof terdampak !== "number") {
    const teks = String(report.deskripsi || "").toLowerCase();
    const semua = Object.values(BARANG).flat();
    const cocok = semua.find(
      (b) => b.nama !== "Lainnya" && teks.includes(b.nama.toLowerCase())
    );
    terdampak = cocok ? cocok.terdampak : 1;
  }
  const urgensi = URGENSI[report.urgensi]
    ? report.urgensi
    : hitungUrgensi(terdampak);
  return { terdampak, urgensi };
}

export function isReportOwner(report, user) {
  if (!report || !user) return false;
  const ownerUname = String(report.pelaporUsername || "").trim().toLowerCase();
  const ownerName = String(report.namaPelapor || "").trim().toLowerCase();
  const userUname = String(user.username || "").trim().toLowerCase();
  const userName = String(user.name || "").trim().toLowerCase();

  if (ownerUname) return ownerUname === userUname;
  return Boolean(ownerName && ownerName === userName);
}

export function kotakRuangan(indexRuang, totalRuang = 8) {
  const margin = 20;
  if (totalRuang <= 4) {
    const lebar = (DENAH_W - margin * 2) / Math.max(totalRuang, 1);
    const tinggi = 180;
    return {
      x: margin + indexRuang * lebar,
      y: margin,
      w: lebar,
      h: tinggi,
    };
  }

  const kolom = Math.ceil(totalRuang / 2);
  const lebar = (DENAH_W - margin * 2) / kolom;
  const tinggi = 130;
  const baris = indexRuang < kolom ? 0 : 1;
  // Baris atas disusun kanan-ke-kiri (mis. E.2.4 E.2.3 E.2.2 E.2.1), baris bawah kiri-ke-kanan (E.2.5..E.2.8)
  const posDalamBaris = indexRuang % kolom;
  const col = baris === 0 ? kolom - 1 - posDalamBaris : posDalamBaris;
  return {
    x: margin + col * lebar,
    y: baris === 0 ? margin : DENAH_H - margin - tinggi,
    w: lebar,
    h: tinggi,
  };
}
