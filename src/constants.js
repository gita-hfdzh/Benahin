export const KATEGORI = ["Elektronik", "Furniture", "Lainnya"];
export const STATUS = ["Menunggu", "Sedang Diproses", "Selesai"];

export const FAKULTAS_LOKASI = [
  {
    id: "fmipa",
    nama: "Fakultas MIPA",
    singkatan: "FMIPA",
    gedung: [
      {
        nama: "Gedung E",
        lantai: [
          {
            lantai: 2,
            label: "Lantai 2",
            ruangan: [
              "E.2.1",
              "E.2.2",
              "E.2.3",
              "E.2.4",
              "E.2.5",
              "E.2.6",
              "E.2.7",
              "E.2.8",
            ],
          },
          {
            lantai: 3,
            label: "Lantai 3",
            ruangan: [
              "E.3.1",
              "E.3.2",
              "E.3.3",
              "E.3.4",
              "E.3.5",
              "E.3.6",
              "E.3.7",
              "E.3.8",
            ],
          },
        ],
      },
      {
        nama: "Gedung D",
        lantai: [
          {
            lantai: 3,
            label: "Lantai 3",
            ruangan: ["D.3.1", "D.3.2", "Teater"],
          },
        ],
      },
      {
        nama: "Gedung A",
        lantai: [
          {
            lantai: 1,
            label: "Area Laboratorium",
            ruangan: [
              "Lab Sistem Informasi dan Database",
              "Lab GIS",
              "Lab Sistem Komputer dan Jaringan",
            ],
          },
        ],
      },
    ],
  },
];

export const FAKULTAS = FAKULTAS_LOKASI.map((f) => f.nama);
export const GEDUNG = FAKULTAS_LOKASI.flatMap((f) => f.gedung.map((g) => g.nama));
export const LANTAI = [1, 2, 3];

export const DEFAULT_ACCOUNTS = {
  admin: {
    username: "admin",
    password: "admin123",
    name: "Admin Sarpras",
    role: "admin",
    email: "admin@benahin.ac.id",
  },
  pelapor: {
    username: "pelapor",
    password: "pelapor123",
    name: "Budi Santoso",
    role: "pelapor",
    email: "pelapor@kampus.ac.id",
  },
};

export const URGENSI = {
  Rendah: { warna: "#0284c7", latar: "#e0f2fe" },
  Sedang: { warna: "#d97706", latar: "#ffedd5" },
  Tinggi: { warna: "#dc2626", latar: "#fee2e2" },
};
export const URUTAN_URGENSI = ["Tinggi", "Sedang", "Rendah"];

export const BATAS_URGENSI = { sedang: 4, tinggi: 16 };

export const BARANG = {
  Elektronik: [
    { nama: "AC", terdampak: 30 },
    { nama: "Proyektor", terdampak: 30 },
    { nama: "Lampu", terdampak: 10 },
    { nama: "Kipas Angin", terdampak: 10 },
    { nama: "Stop Kontak", terdampak: 2 },
    { nama: "Komputer", terdampak: 1 },
  ],
  Furniture: [
    { nama: "Kursi", terdampak: 1 },
    { nama: "Meja", terdampak: 2 },
    { nama: "Lemari", terdampak: 3 },
    { nama: "Papan Tulis", terdampak: 30 },
  ],
  Lainnya: [
    { nama: "Plafon atau Atap Bocor", terdampak: 30 },
    { nama: "Pintu", terdampak: 10 },
    { nama: "Jendela", terdampak: 5 },
    { nama: "Lainnya", terdampak: 1 },
  ],
};
