import { useState } from "react";
import { useReports } from "../context/ReportsContext";
import { FAKULTAS_LOKASI, URGENSI, URUTAN_URGENSI, BATAS_URGENSI } from "../constants";
import { getLokasi, getGedungByFakultas, getLantaiByGedung } from "../utils/lokasi";
import DenahLantai from "../components/DenahLantai";
import "./Denah.css";

export default function Denah() {
  const { reports } = useReports();
  const [fakultas, setFakultas] = useState(FAKULTAS_LOKASI[0].nama);
  const daftarGedung = getGedungByFakultas(fakultas);
  const [gedung, setGedung] = useState(daftarGedung[0]?.nama || "");
  const daftarLantai = getLantaiByGedung(gedung, fakultas);
  const [lantai, setLantai] = useState(daftarLantai[0]?.lantai ?? 1);
  const [tampilSelesai, setTampilSelesai] = useState(false);

  const aktif = reports.filter((r) => tampilSelesai || r.status !== "Selesai");
  const bisaDitandai = aktif.filter((r) => getLokasi(r));
  const tidakBisa = aktif.length - bisaDitandai.length;

  const handlePilihFakultas = (namaFak) => {
    setFakultas(namaFak);
    const geds = getGedungByFakultas(namaFak);
    const ged = geds[0]?.nama || "";
    setGedung(ged);
    const lans = getLantaiByGedung(ged, namaFak);
    setLantai(lans[0]?.lantai ?? 1);
  };

  const handlePilihGedung = (namaGedung) => {
    setGedung(namaGedung);
    const lans = getLantaiByGedung(namaGedung, fakultas);
    setLantai(lans[0]?.lantai ?? 1);
  };

  const jumlahGedung = (g) =>
    bisaDitandai.filter((r) => r.gedung === g).length;
  const jumlahLantai = (l) =>
    bisaDitandai.filter(
      (r) => r.gedung === gedung && getLokasi(r)?.lantai === l
    ).length;

  const lantaiObj = daftarLantai.find((l) => l.lantai === lantai) || daftarLantai[0];

  const ketLevel = {
    Rendah: `kurang dari ${BATAS_URGENSI.sedang} orang terdampak`,
    Sedang: `${BATAS_URGENSI.sedang} sampai ${BATAS_URGENSI.tinggi - 1} orang terdampak`,
    Tinggi: `${BATAS_URGENSI.tinggi} orang atau lebih terdampak`,
  };

  return (
    <div className="denah-page">
      <header className="denah-header">
        <h1>Denah Kerusakan</h1>
        <p>
          Titik menunjukkan lokasi kerusakan fasilitas berdasarkan fakultas, gedung, dan ruangan terbaru. Arahkan kursor ke titik untuk melihat detailnya.
        </p>
      </header>

      <section className="denah-panel">
        <div className="denah-kontrol">
          <span className="denah-label">Fakultas:</span>
          {FAKULTAS_LOKASI.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`denah-chip ${fakultas === f.nama ? "active" : ""}`}
              onClick={() => handlePilihFakultas(f.nama)}
            >
              {f.nama}
            </button>
          ))}
        </div>

        <div className="denah-kontrol">
          <span className="denah-label">Gedung:</span>
          {daftarGedung.map((g) => (
            <button
              key={g.nama}
              type="button"
              className={`denah-chip ${gedung === g.nama ? "active" : ""}`}
              onClick={() => handlePilihGedung(g.nama)}
            >
              {g.nama} ({jumlahGedung(g.nama)})
            </button>
          ))}
        </div>

        <div className="denah-kontrol">
          <span className="denah-label">Lantai / Area:</span>
          {daftarLantai.map((l) => (
            <button
              key={l.lantai}
              type="button"
              className={`denah-chip ${lantai === l.lantai ? "active" : ""}`}
              onClick={() => setLantai(l.lantai)}
            >
              {l.label} ({jumlahLantai(l.lantai)})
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
          {fakultas} · {gedung} · {lantaiObj?.label || `Lantai ${lantai}`}
        </h2>
        <DenahLantai gedung={gedung} lantai={lantai} reports={bisaDitandai} />

        <div className="denah-legenda">
          {URUTAN_URGENSI.map((u) => (
            <span key={u} className="denah-legenda-item">
              <span
                className="denah-legenda-kotak"
                style={{ background: URGENSI[u].warna }}
              />
              <span>
                <strong>{u}</strong>: {ketLevel[u]}
              </span>
            </span>
          ))}
        </div>

        {tidakBisa > 0 && (
          <p className="denah-catatan">
            {tidakBisa} laporan tidak ditampilkan karena ruangannya tidak terdaftar pada denah terbaru.
          </p>
        )}
      </section>
    </div>
  );
}
