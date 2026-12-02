import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

function svgDataUrl(bg, accent, label, sub) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
    <rect width="640" height="400" fill="${bg}"/>
    <rect x="32" y="32" width="576" height="336" rx="18" fill="#ffffff" stroke="${accent}" stroke-width="4"/>
    <circle cx="320" cy="155" r="46" fill="${accent}" opacity="0.16"/>
    <text x="320" y="165" text-anchor="middle" font-family="Arial, sans-serif" font-size="34" font-weight="700" fill="${accent}">${label}</text>
    <text x="320" y="245" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="600" fill="#1e293b">${sub}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const SAMPLE_BEFORE_PROYEKTOR = svgDataUrl(
  "#fef2f2",
  "#dc2626",
  "BEFORE",
  "Proyektor Gedung D (Teater) Mati"
);
const SAMPLE_AFTER_PROYEKTOR = svgDataUrl(
  "#f0fdf4",
  "#16a34a",
  "AFTER",
  "Lampu Proyektor Diganti & Menyala Normal"
);

const SEED_REPORTS = [
  {
    id: 1,
    namaPelapor: "Budi Santoso",
    pelaporUsername: "pelapor",
    fakultas: "Fakultas MIPA",
    gedung: "Gedung E",
    lantai: 2,
    ruangan: "E.2.1",
    kategori: "Elektronik",
    jenisBarang: "AC",
    terdampak: 30,
    urgensi: "Tinggi",
    deskripsi: "AC ruang kelas tidak dingin dan meneteskan air",
    foto: null,
    status: "Menunggu",
    tanggal: "2026-11-28",
    timeline: [
      {
        id: "tl-1-1",
        status: "Menunggu",
        judul: "Laporan Diterima",
        deskripsi: "Laporan masuk antrean verifikasi Admin Sarpras.",
        aktor: "Budi Santoso",
        waktu: "2026-11-28T08:15:00.000Z",
      },
    ],
    verifikasiPelapor: { status: "belum", catatan: "", waktu: null, oleh: "" },
  },
  {
    id: 2,
    namaPelapor: "Budi Santoso",
    pelaporUsername: "pelapor",
    fakultas: "Fakultas MIPA",
    gedung: "Gedung A",
    lantai: 1,
    ruangan: "Lab Sistem Informasi dan Database",
    kategori: "Elektronik",
    jenisBarang: "Komputer",
    terdampak: 1,
    urgensi: "Rendah",
    deskripsi: "Unit PC meja 04 mati total saat dinyalakan",
    foto: null,
    status: "Sedang Diproses",
    tanggal: "2026-11-29",
    estimasiSelesai: "2-3 Hari",
    catatanAdmin: "Teknisi lab sedang mengecek power supply unit.",
    timeline: [
      {
        id: "tl-2-1",
        status: "Menunggu",
        judul: "Laporan Diterima",
        deskripsi: "Laporan masuk antrean verifikasi Admin Sarpras.",
        aktor: "Budi Santoso",
        waktu: "2026-11-29T09:00:00.000Z",
      },
      {
        id: "tl-2-2",
        status: "Sedang Diproses",
        judul: "Teknisi Mulai Memperbaiki",
        deskripsi:
          "Estimasi selesai: 2-3 Hari. Teknisi lab sedang mengecek power supply unit.",
        aktor: "Admin Sarpras",
        waktu: "2026-11-29T10:30:00.000Z",
      },
    ],
    verifikasiPelapor: { status: "belum", catatan: "", waktu: null, oleh: "" },
  },
  {
    id: 3,
    namaPelapor: "Budi Santoso",
    pelaporUsername: "pelapor",
    fakultas: "Fakultas MIPA",
    gedung: "Gedung D",
    lantai: 3,
    ruangan: "Teater",
    kategori: "Elektronik",
    jenisBarang: "Proyektor",
    terdampak: 30,
    urgensi: "Tinggi",
    deskripsi: "Proyektor utama ruang Teater mati mendadak",
    foto: SAMPLE_BEFORE_PROYEKTOR,
    status: "Selesai",
    tanggal: "2026-11-27",
    estimasiSelesai: "1 Hari",
    buktiSelesai: SAMPLE_AFTER_PROYEKTOR,
    catatanAdmin: "Komponen lampu proyektor telah diganti baru dan diuji.",
    timeline: [
      {
        id: "tl-3-1",
        status: "Menunggu",
        judul: "Laporan Diterima",
        deskripsi: "Laporan masuk antrean verifikasi Admin Sarpras.",
        aktor: "Budi Santoso",
        waktu: "2026-11-27T07:45:00.000Z",
      },
      {
        id: "tl-3-2",
        status: "Sedang Diproses",
        judul: "Teknisi Mulai Memperbaiki",
        deskripsi: "Estimasi selesai: 1 Hari. Teknisi menuju ruang Teater.",
        aktor: "Admin Sarpras",
        waktu: "2026-11-27T08:20:00.000Z",
      },
      {
        id: "tl-3-3",
        status: "Selesai",
        judul: "Perbaikan Selesai",
        deskripsi:
          "Komponen lampu proyektor telah diganti baru dan diuji. Menunggu konfirmasi pelapor.",
        aktor: "Admin Sarpras",
        waktu: "2026-11-27T14:10:00.000Z",
      },
    ],
    verifikasiPelapor: { status: "menunggu", catatan: "", waktu: null, oleh: "" },
  },
];

const SEED_NOTIFICATIONS = [
  {
    id: "notif-seed-1",
    reportId: 2,
    targetRole: "pelapor",
    targetUsername: "pelapor",
    targetName: "Budi Santoso",
    type: "status_diproses",
    judul: "Teknisi mulai memperbaiki",
    pesan:
      "Laporan di Gedung A (Lab Sistem Informasi dan Database) sedang diperbaiki. Estimasi: 2-3 Hari.",
    waktu: "2026-11-29T10:30:00.000Z",
    dibaca: false,
  },
  {
    id: "notif-seed-2",
    reportId: 3,
    targetRole: "pelapor",
    targetUsername: "pelapor",
    targetName: "Budi Santoso",
    type: "status_selesai",
    judul: "Perbaikan selesai — perlu verifikasi",
    pesan:
      "Perbaikan di Gedung D (Teater) selesai. Silakan cek foto before-after dan konfirmasi hasilnya.",
    waktu: "2026-11-27T14:10:00.000Z",
    dibaca: false,
  },
];

let writeQueue = Promise.resolve();

function normalizeReport(report) {
  const timeline = Array.isArray(report.timeline) && report.timeline.length > 0
    ? report.timeline
    : [
        {
          id: `tl-${report.id}-init`,
          status: report.status || "Menunggu",
          judul: "Laporan Diterima",
          deskripsi: "Laporan tercatat di sistem.",
          aktor: report.namaPelapor || "Pelapor",
          waktu: report.tanggal
            ? `${report.tanggal}T08:00:00.000Z`
            : new Date().toISOString(),
        },
      ];

  const verifikasiPelapor = report.verifikasiPelapor || {
    status: report.status === "Selesai" ? "menunggu" : "belum",
    catatan: "",
    waktu: null,
    oleh: "",
  };

  return {
    fakultas: "Fakultas MIPA",
    pengikut: [],
    ...report,
    timeline,
    verifikasiPelapor,
  };
}

function ensureDbFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial = {
      reports: SEED_REPORTS.map(normalizeReport),
      notifications: SEED_NOTIFICATIONS,
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), "utf-8");
  }
}

export function readDb() {
  ensureDbFile();
  try {
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return {
      reports: Array.isArray(parsed.reports)
        ? parsed.reports.map(normalizeReport)
        : [],
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : [],
    };
  } catch {
    return {
      reports: SEED_REPORTS.map(normalizeReport),
      notifications: SEED_NOTIFICATIONS,
    };
  }
}

export function mutateDb(mutator) {
  const task = writeQueue.then(() => {
    const db = readDb();
    const result = mutator(db);
    ensureDbFile();
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
    return result;
  });
  writeQueue = task.catch(() => {});
  return task;
}

export function makeId(prefix = "id") {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
