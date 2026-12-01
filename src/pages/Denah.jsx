import { useState } from "react";
import { useReports } from "../context/ReportsContext";
import { GEDUNG, LANTAI, URGENSI, URUTAN_URGENSI, BATAS_URGENSI } from "../constants";
import { getLokasi } from "../utils/lokasi";
import DenahLantai from "../components/DenahLantai";
import "./Denah.css";

export default function Denah() {
    const { reports } = useReports();
    const [gedung, setGedung] = useState(GEDUNG[0]);
    const [lantai, setLantai] = useState(LANTAI[0]);
    const [tampilSelesai, setTampilSelesai] = useState(false);

    const aktif = reports.filter((r) => tampilSelesai || r.status !== "Selesai");
    const bisaDitandai = aktif.filter((r) => getLokasi(r));
    const tidakBisa = aktif.length - bisaDitandai.length;

    const jumlahGedung = (g) => bisaDitandai.filter((r) => r.gedung === g).length;
    const jumlahLantai = (l) =>
        bisaDitandai.filter((r) => r.gedung === gedung && getLokasi(r).lantai === l).length;

    const ketLevel = {
        Rendah: `kurang dari ${BATAS_URGENSI.sedang} orang terdampak`,
        Sedang: `${BATAS_URGENSI.sedang} sampai ${BATAS_URGENSI.tinggi - 1} orang terdampak`,
        Tinggi: `${BATAS_URGENSI.tinggi} orang atau lebih terdampak`,
    };

    return (
        <div className="denah-page">
            <header className="denah-header">
                <h1>Denah Kerusakan</h1>
                <p>Titik menunjukkan lokasi kerusakan fasilitas. Arahkan kursor ke titik untuk melihat detailnya.</p>
            </header>

            <section className="denah-panel">
                <div className="denah-kontrol">
                    <span className="denah-label">Gedung:</span>
                    {GEDUNG.map((g) => (
                        <button
                            key={g}
                            type="button"
                            className={`denah-chip ${gedung === g ? "active" : ""}`}
                            onClick={() => setGedung(g)}
                        >
                            {g} ({jumlahGedung(g)})
                        </button>
                    ))}
                </div>

                <div className="denah-kontrol">
                    <span className="denah-label">Lantai:</span>
                    {LANTAI.map((l) => (
                        <button
                            key={l}
                            type="button"
                            className={`denah-chip ${lantai === l ? "active" : ""}`}
                            onClick={() => setLantai(l)}
                        >
                            Lantai {l} ({jumlahLantai(l)})
                        </button>
                    ))}
                    <label className="denah-centang">
                        <input
                            type="checkbox"
                            checked={tampilSelesai}
                            onChange={(e) => setTampilSelesai(e.target.checked)}
                        />
                        Tampilkan laporan yang sudah selesai
                    </label>
                </div>
            </section>

            <section className="denah-panel">
                <h2 className="denah-judul">
                    {gedung}, Lantai {lantai}
                </h2>
                <DenahLantai gedung={gedung} lantai={lantai} reports={bisaDitandai} />

                <div className="denah-legenda">
                    {URUTAN_URGENSI.map((u) => (
                        <span key={u} className="denah-legenda-item">
                            <span className="denah-legenda-kotak" style={{ background: URGENSI[u].warna }} />
                            <span>
                                <strong>{u}</strong>: {ketLevel[u]}
                            </span>
                        </span>
                    ))}
                </div>

                {tidakBisa > 0 && (
                    <p className="denah-catatan">
                        {tidakBisa} laporan tidak ditampilkan karena format ruangannya tidak dikenali.
                    </p>
                )}
            </section>
        </div>
    );
}