import { BARANG, BATAS_URGENSI, LANTAI, RUANG_PER_LANTAI, URGENSI } from "../constants";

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

export function kodeRuangan(gedung, lantai, nomor) {
    return `${String(gedung).replace("Gedung ", "")}.${lantai}.${nomor}`;
}

function bacaRuangan(ruangan) {
    const m = String(ruangan || "")
        .trim()
        .match(/^[A-Za-z]?[\s.-]*(\d)[\s.-]*(\d{1,2})$/);
    if (!m) return null;
    return { lantai: Number(m[1]), nomor: Number(m[2]) };
}

export function getLokasi(report) {
    let lantai = Number(report.lantai);
    let nomor = Number(report.nomorRuang);
    if (!lantai || !nomor) {
        const hasil = bacaRuangan(report.ruangan);
        if (!hasil) return null;
        lantai = hasil.lantai;
        nomor = hasil.nomor;
    }
    if (!LANTAI.includes(lantai) || nomor < 1 || nomor > RUANG_PER_LANTAI) return null;
    return { lantai, nomor };
}

export function getDampak(report) {
    let terdampak = report.terdampak;
    if (typeof terdampak !== "number") {
        const teks = String(report.deskripsi || "").toLowerCase();
        const semua = Object.values(BARANG).flat();
        const cocok = semua.find((b) => b.nama !== "Lainnya" && teks.includes(b.nama.toLowerCase()));
        terdampak = cocok ? cocok.terdampak : 1;
    }
    const urgensi = URGENSI[report.urgensi] ? report.urgensi : hitungUrgensi(terdampak);
    return { terdampak, urgensi };
}

export function kotakRuangan(nomor) {
    const kolom = RUANG_PER_LANTAI / 2;
    const margin = 20;
    const lebar = (DENAH_W - margin * 2) / kolom;
    const tinggi = 130;
    const baris = nomor <= kolom ? 0 : 1;
    const idx = (nomor - 1) % kolom;
    return {
        x: margin + idx * lebar,
        y: baris === 0 ? margin : DENAH_H - margin - tinggi,
        w: lebar,
        h: tinggi,
    };
}