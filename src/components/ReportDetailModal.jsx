import { useState } from "react";
import { useReports } from "../context/ReportsContext";
import { useAuth } from "../context/AuthContext";
import { formatTanggalWaktu } from "../utils/formatWaktu";
import { getLokasi } from "../utils/lokasi";
import UrgensiBadge from "./UrgensiBadges";
import "./ReportDetailModal.css";

function getTimelineTone(status) {
  if (status === "Selesai" || status === "Terverifikasi") return "green";
  if (status === "Sedang Diproses") return "amber";
  return "blue";
}

export default function ReportDetailModal({ reportId, onClose }) {
  const { reports, verifyRepair } = useReports();
  const { isPelapor } = useAuth() || {};

  const report = reports.find((r) => r.id === reportId);
  const [compareMode, setCompareMode] = useState("side");
  const [sliderPos, setSliderPos] = useState(50);
  const [rejectMode, setRejectMode] = useState(false);
  const [catatanVerifikasi, setCatatanVerifikasi] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!report) return null;

  const lokasi = getLokasi(report);
  const hasBefore = Boolean(report.foto);
  const hasAfter = Boolean(report.buktiSelesai);
  const canVerify =
    isPelapor &&
    report.status === "Selesai" &&
    report.verifikasiPelapor?.status === "menunggu" &&
    hasAfter;

  const handleConfirm = async () => {
    setSubmitting(true);
    setErrorMsg("");
    try {
      await verifyRepair(report.id, {
        hasil: "terkonfirmasi",
        catatan: catatanVerifikasi.trim(),
      });
      setCatatanVerifikasi("");
      setRejectMode(false);
    } catch (err) {
      setErrorMsg(err.message || "Gagal menyimpan konfirmasi.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!catatanVerifikasi.trim()) {
      setErrorMsg("Tuliskan alasan mengapa kerusakan belum teratasi.");
      return;
    }
    setSubmitting(true);
    setErrorMsg("");
    try {
      await verifyRepair(report.id, {
        hasil: "ditolak",
        catatan: catatanVerifikasi.trim(),
      });
      setCatatanVerifikasi("");
      setRejectMode(false);
    } catch (err) {
      setErrorMsg(err.message || "Gagal mengirim permintaan perbaikan ulang.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-card detail-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h3>Detail & Progres Laporan #{report.id}</h3>
            <small className="detail-subtitle">
              {report.fakultas || lokasi?.fakultas || "Fakultas MIPA"} ·{" "}
              {report.gedung} · {report.ruangan}
              {lokasi ? ` (${lokasi.labelLantai})` : ""}
            </small>
          </div>
          <button className="modal-close-btn" onClick={onClose} type="button">
            ✕
          </button>
        </div>

        <div className="detail-modal-body">
          {/* Ringkasan */}
          <section className="detail-summary-card">
            <div className="detail-summary-top">
              <div>
                <h4>{report.deskripsi}</h4>
                <p className="detail-meta-line">
                  Pelapor: <strong>{report.namaPelapor}</strong> · Barang:{" "}
                  <strong>
                    {report.jenisBarang || report.kategori} ({report.kategori})
                  </strong>{" "}
                  · Tanggal: {report.tanggal}
                </p>
              </div>
              <div className="detail-badges">
                <span
                  className={`status-badge status-${report.status
                    ?.toLowerCase()
                    .replace(/\s+/g, "-")}`}
                >
                  {report.status}
                </span>
                <UrgensiBadge report={report} />
              </div>
            </div>

            {(report.estimasiSelesai || report.catatanAdmin) && (
              <div className="detail-admin-notes">
                {report.estimasiSelesai && (
                  <span>
                    <strong>Estimasi pengerjaan:</strong>{" "}
                    {report.estimasiSelesai}
                  </span>
                )}
                {report.catatanAdmin && (
                  <span>
                    <strong>Catatan teknisi/admin:</strong>{" "}
                    {report.catatanAdmin}
                  </span>
                )}
              </div>
            )}
          </section>

          {/* Status Verifikasi Pelapor */}
          {report.verifikasiPelapor?.status === "terkonfirmasi" && (
            <div className="verify-banner verify-banner-ok">
              <strong>✓ Perbaikan Telah Dikonfirmasi Pelapor</strong>
              <span>
                Dikonfirmasi oleh {report.verifikasiPelapor.oleh || "Pelapor"} pada{" "}
                {formatTanggalWaktu(report.verifikasiPelapor.waktu)}.
                {report.verifikasiPelapor.catatan
                  ? ` Catatan: "${report.verifikasiPelapor.catatan}"`
                  : ""}
              </span>
            </div>
          )}

          {report.verifikasiPelapor?.status === "ditolak" && (
            <div className="verify-banner verify-banner-warn">
              <strong>↺ Pelapor Meminta Perbaikan Ulang</strong>
              <span>
                Catatan pelapor: &ldquo;{report.verifikasiPelapor.catatan}&rdquo;
              </span>
            </div>
          )}

          {/* Before-After Repair Comparison */}
          <section className="detail-section">
            <div className="detail-section-header">
              <h5>Perbandingan Foto Sebelum & Sesudah Perbaikan</h5>
              {hasBefore && hasAfter && (
                <div className="compare-toggle">
                  <button
                    type="button"
                    className={compareMode === "side" ? "active" : ""}
                    onClick={() => setCompareMode("side")}
                  >
                    Berdampingan
                  </button>
                  <button
                    type="button"
                    className={compareMode === "slider" ? "active" : ""}
                    onClick={() => setCompareMode("slider")}
                  >
                    Slider Before-After
                  </button>
                </div>
              )}
            </div>

            {compareMode === "slider" && hasBefore && hasAfter ? (
              <div className="ba-slider-box">
                <div className="ba-slider-frame">
                  <img
                    src={report.buktiSelesai}
                    alt="Sesudah perbaikan"
                    className="ba-img-base"
                  />
                  <div
                    className="ba-img-overlay"
                    style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                  >
                    <img src={report.foto} alt="Sebelum perbaikan" />
                  </div>
                  <div
                    className="ba-divider"
                    style={{ left: `${sliderPos}%` }}
                  />
                  <span className="ba-tag ba-tag-before">BEFORE</span>
                  <span className="ba-tag ba-tag-after">AFTER</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={sliderPos}
                  onChange={(e) => setSliderPos(Number(e.target.value))}
                  className="ba-range"
                  aria-label="Geser perbandingan foto sebelum dan sesudah"
                />
              </div>
            ) : (
              <div className="ba-grid">
                <div className="ba-card">
                  <span className="ba-card-label label-before">
                    Sebelum Perbaikan (Before)
                  </span>
                  {hasBefore ? (
                    <img src={report.foto} alt="Foto sebelum perbaikan" />
                  ) : (
                    <div className="ba-placeholder">
                      Pelapor tidak melampirkan foto kerusakan awal.
                    </div>
                  )}
                </div>

                <div className="ba-card">
                  <span className="ba-card-label label-after">
                    Sesudah Perbaikan (After)
                  </span>
                  {hasAfter ? (
                    <img
                      src={report.buktiSelesai}
                      alt="Foto sesudah perbaikan"
                    />
                  ) : (
                    <div className="ba-placeholder">
                      Menunggu teknisi mengunggah foto sesudah perbaikan.
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Aksi Konfirmasi Pelapor */}
          {canVerify && (
            <section className="verify-action-box">
              <h5>Konfirmasi Hasil Perbaikan</h5>
              <p>
                Periksa perbandingan foto di atas. Apakah kerusakan di{" "}
                <strong>{report.ruangan}</strong> sudah benar-benar tertangani?
              </p>

              {errorMsg && <div className="verify-error">{errorMsg}</div>}

              {!rejectMode ? (
                <>
                  <textarea
                    rows="2"
                    placeholder="Catatan tambahan (opsional, misalnya: AC sudah dingin kembali)"
                    value={catatanVerifikasi}
                    onChange={(e) => setCatatanVerifikasi(e.target.value)}
                  />
                  <div className="verify-btn-row">
                    <button
                      type="button"
                      className="btn-verify-confirm"
                      disabled={submitting}
                      onClick={handleConfirm}
                    >
                      {submitting
                        ? "Menyimpan..."
                        : "✓ Ya, Kerusakan Sudah Teratasi"}
                    </button>
                    <button
                      type="button"
                      className="btn-verify-reject"
                      disabled={submitting}
                      onClick={() => {
                        setErrorMsg("");
                        setRejectMode(true);
                      }}
                    >
                      ✕ Belum Teratasi (Perlu Perbaikan Ulang)
                    </button>
                  </div>
                </>
              ) : (
                <form onSubmit={handleReject} className="verify-reject-form">
                  <label htmlFor="reject-note">
                    Jelaskan bagian yang masih bermasalah <span className="required">*</span>
                  </label>
                  <textarea
                    id="reject-note"
                    rows="3"
                    placeholder="Contoh: AC masih mengeluarkan suara berisik dan belum dingin..."
                    value={catatanVerifikasi}
                    onChange={(e) => setCatatanVerifikasi(e.target.value)}
                    required
                  />
                  <div className="verify-btn-row">
                    <button
                      type="button"
                      className="btn-cancel"
                      onClick={() => {
                        setRejectMode(false);
                        setErrorMsg("");
                      }}
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="btn-verify-reject-submit"
                      disabled={submitting}
                    >
                      {submitting
                        ? "Mengirim..."
                        : "Kirim Permintaan Perbaikan Ulang"}
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}

          {/* Timeline Perkembangan Laporan */}
          <section className="detail-section">
            <h5>Timeline Perkembangan Laporan</h5>
            <ol className="report-timeline">
              {(report.timeline || []).map((item, idx) => {
                const isLast = idx === (report.timeline || []).length - 1;
                return (
                  <li
                    key={item.id || idx}
                    className={`timeline-step ${isLast ? "latest" : ""}`}
                  >
                    <span
                      className={`timeline-dot dot-${getTimelineTone(
                        item.status
                      )}`}
                    />
                    <div className="timeline-content">
                      <div className="timeline-top">
                        <strong>{item.judul}</strong>
                        <small>{formatTanggalWaktu(item.waktu)}</small>
                      </div>
                      <p>{item.deskripsi}</p>
                      <small className="timeline-actor">
                        Oleh: {item.aktor || "Sistem"} · Status: {item.status}
                      </small>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
