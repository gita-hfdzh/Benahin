import { URGENSI } from "../constants";
import { getLokasi, getDampak } from "../utils/lokasi";
import DenahLantai from "./DenahLantai";

export default function DenahModal({ report, semuaLaporan, onClose }) {
    const lokasi = getLokasi(report);
    const { urgensi, terdampak } = getDampak(report);

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-card denah-modal-card" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Lokasi Laporan #{report.id}</h3>
                    <button className="modal-close-btn" onClick={onClose} type="button">
                        ✕
                    </button>
                </div>

                <div className="denah-modal-body">
                    <div className="denah-modal-info">
                        <span><strong>Kerusakan:</strong> {report.deskripsi}</span>
                        <span><strong>Lokasi:</strong> {report.gedung}, ruangan {report.ruangan}{lokasi ? `, lantai ${lokasi.lantai}` : ""}</span>
                        <span><strong>Perkiraan terdampak:</strong> {terdampak} orang</span>
                        <span>
                            <strong>Urgensi:</strong>{" "}
                            <b style={{ color: URGENSI[urgensi].warna }}>{urgensi}</b>
                        </span>
                    </div>

                    {lokasi ? (
                        <DenahLantai
                            gedung={report.gedung}
                            lantai={lokasi.lantai}
                            reports={semuaLaporan.filter((r) => r.status !== "Selesai" || r.id === report.id)}
                            highlightId={report.id}
                        />
                    ) : (
                        <p className="denah-kosong">
                            Lokasi laporan ini belum bisa ditandai di denah karena format ruangan tidak dikenali.
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}