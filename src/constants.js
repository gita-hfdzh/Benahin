export const KATEGORI = ["Elektronik", "Furniture", "Lainnya"];
export const GEDUNG = ["Gedung A", "Gedung B", "Gedung C", "Gedung D", "Gedung E", "Gedung F"];
export const STATUS = ["Menunggu", "Sedang Diproses", "Selesai"];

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

export const LANTAI = [1, 2, 3, 4];
export const RUANG_PER_LANTAI = 8;

export const URGENSI = {
  Rendah: { warna: "#0284c7", latar: "#e0f2fe" },
  Sedang: { warna: "#c2410c", latar: "#ffedd5" },
  Tinggi: { warna: "#c51515", latar: "#fee2e2" },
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