import { useMemo, useState } from "react";
import { useReports } from "../context/ReportsContext";
import { BARANG, GEDUNG, URGENSI, URUTAN_URGENSI } from "../constants";
import { getDampak } from "../utils/lokasi";
import UrgensiBadge from "../components/UrgensiBadges";
import "./Analitik.css";

const BOBOT = { Tinggi: 3, Sedang: 2, Rendah: 1 };

// Nama jenis kerusakan: pakai jenisBarang kalau ada, kalau tidak tebak dari deskripsi
function namaKerusakan(report) {
    if (report.jenisBarang) return report.jenisBarang;
    const teks = String(report.deskripsi || "").toLowerCase();
    const semua = Object.values(BARANG).flat();
    const cocok = semua.find((b) => b.nama !== "Lainnya" && teks.includes(b.nama.toLowerCase()));
    return cocok ? cocok.nama : "Lainnya";
}

function umurHari(tanggal) {
    if (!tanggal) return 0;
    const selisih = Date.now() - new Date(tanggal).getTime();
    return Math.max(0, Math.floor(selisih / 86400000));
}

function BarList({ data, warna = "#173b70" }) {
    const maks = Math.max(1, ...data.map((d) => d.jumlah));
    if (data.length === 0) return <p className="analitik-kosong">Belum ada data.</p>;
    return (
        <ul className="bar-list">
            {data.map((d) => (
                <li key={d.label}>
                    <span className="bar-label">{d.label}</span>
                    <div className="bar-track">
                        <div className="bar-fill" style={{ width: `${(d.jumlah / maks) * 100}%`, background: warna }} />
                    </div>
                    <span className="bar-value">{d.jumlah}</span>
                </li>
            ))}
        </ul>
    );
}

export default function Analitik() {
    const { reports } = useReports();
    const [tampilSelesai, setTampilSelesai] = useState(false);

    const data = useMemo(() => {
        const diperkaya = reports.map((r) => ({ ...r, ...getDampak(r), jenis: namaKerusakan(r) }));
        const aktif = diperkaya.filter((r) => r.status !== "Selesai");

        // Antrean prioritas: urgensi -> jumlah terdampak -> laporan paling lama
        const antrean = [...aktif].sort(
            (a, b) =>
                BOBOT[b.urgensi] - BOBOT[a.urgensi] ||
                b.terdampak - a.terdampak ||
                String(a.tanggal).localeCompare(String(b.tanggal))
        );

        const hitung = (list, kunci) => {
            const peta = {};
            list.forEach((r) => {
                const k = kunci(r);
                peta[k] = (peta[k] || 0) + 1;
            });
            return Object.entries(peta)
                .map(([label, jumlah]) => ({ label, jumlah }))
                .sort((a, b) => b.jumlah - a.jumlah);
        };

        const sumber = tampilSelesai ? diperkaya : aktif;

        const perGedung = GEDUNG.map((g) => {
            const milik = aktif.filter((r) => r.gedung === g);
            return {
                gedung: g,
                aktif: milik.length,
                tinggi: milik.filter((r) => r.urgensi === "Tinggi").length,
                terdampak: milik.reduce((s, r) => s + r.terdampak, 0),
            };
        }).sort((a, b) => b.tinggi - a.tinggi || b.aktif - a.aktif || b.terdampak - a.terdampak);

        return {
            antrean,
            perUrgensi: URUTAN_URGENSI.map((u) => ({ level: u, jumlah: aktif.filter((r) => r.urgensi === u).length })),
            perGedung,
            topKerusakan: hitung(sumber, (r) => r.jenis).slice(0, 6),
            perKategori: hitung(sumber, (r) => r.kategori),
            totalSumber: sumber.length,
        };
    }, [reports, tampilSelesai]);

    const gedungTeratas = data.perGedung[0]?.aktif > 0 ? data.perGedung[0] : null;
    const maksGedung = Math.max(1, ...data.perGedung.map((g) => g.aktif));

    return (
        <div className="analitik-page">
            <header className="analitik-header">
                <h1>Prioritas &amp; Analitik</h1>
                <p>
                    Antrean perbaikan diurutkan otomatis berdasarkan urgensi dan jumlah pengguna yang terdampak,
                    ditambah statistik kerusakan supaya penanganan lebih terarah.
                </p>
            </header>

            <section className="analitik-cards">
                {data.perUrgensi.map(({ level, jumlah }) => (
                    <article
                        key={level}
                        className="analitik-card"
                        style={{ borderLeftColor: URGENSI[level].warna }}
                    >
                        <span className="card-label">Prioritas {level}</span>
                        <span className="card-value" style={{ color: URGENSI[level].warna }}>{jumlah}</span>
                        <small>laporan belum selesai</small>
                    </article>
                ))}
                <article className="analitik-card sorotan">
                    <span className="card-label">Gedung paling butuh perhatian</span>
                    <span className="card-value">{gedungTeratas ? gedungTeratas.gedung : "-"}</span>
                    <small>
                        {gedungTeratas
                            ? `${gedungTeratas.aktif} laporan aktif, ${gedungTeratas.tinggi} prioritas tinggi`
                            : "Tidak ada laporan aktif"}
                    </small>
                </article>
            </section>

            <section className="analitik-panel">
                <div className="panel-head">
                    <h2>Antrean Prioritas Perbaikan</h2>
                    <small>Laporan yang sudah selesai tidak ikut diurutkan.</small>
                </div>
                {data.antrean.length === 0 ? (
                    <p className="analitik-kosong">Tidak ada laporan yang perlu ditangani.</p>
                ) : (
                    <div className="table-responsive">
                        <table className="analitik-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Lokasi</th>
                                    <th>Kerusakan</th>
                                    <th>Terdampak</th>
                                    <th>Urgensi</th>
                                    <th>Status</th>
                                    <th>Menunggu</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.antrean.map((r, i) => (
                                    <tr key={r.id}>
                                        <td className="rank">{i + 1}</td>
                                        <td>
                                            <strong>{r.gedung}</strong>
                                            <small className="sub">{r.ruangan}</small>
                                        </td>
                                        <td>
                                            <strong>{r.jenis}</strong>
                                            <small className="sub">{r.deskripsi}</small>
                                        </td>
                                        <td>{r.terdampak} orang</td>
                                        <td><UrgensiBadge report={r} /></td>
                                        <td>
                                            <span className={`status-badge status-${r.status?.toLowerCase().replace(/\s+/g, "-")}`}>
                                                {r.status}
                                            </span>
                                        </td>
                                        <td>{umurHari(r.tanggal)} hari</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            <section className="analitik-grid">
                <div className="analitik-panel">
                    <div className="panel-head">
                        <h2>Laporan Aktif per Gedung</h2>
                        <small>Urut dari yang paling mendesak.</small>
                    </div>
                    <ul className="gedung-list">
                        {data.perGedung.map((g) => (
                            <li key={g.gedung}>
                                <span className="bar-label">{g.gedung}</span>
                                <div className="bar-track">
                                    <div className="bar-fill" style={{ width: `${(g.aktif / maksGedung) * 100}%` }} />
                                </div>
                                <span className="bar-value">{g.aktif}</span>
                                {g.tinggi > 0 && <span className="tag-tinggi">{g.tinggi} tinggi</span>}
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="analitik-panel">
                    <div className="panel-head">
                        <h2>Kerusakan Paling Sering</h2>
                        <label className="toggle-selesai">
                            <input
                                type="checkbox"
                                checked={tampilSelesai}
                                onChange={(e) => setTampilSelesai(e.target.checked)}
                            />
                            Termasuk yang sudah selesai
                        </label>
                    </div>
                    <BarList data={data.topKerusakan} warna="#c51515" />

                    <h3 className="sub-title">Per Kategori</h3>
                    <BarList data={data.perKategori} warna="#0284c7" />
                    <small className="catatan">Dihitung dari {data.totalSumber} laporan.</small>
                </div>
            </section>
        </div>
    );
}
