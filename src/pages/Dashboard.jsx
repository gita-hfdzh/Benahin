import { useState } from "react";
import { useReports } from "../context/ReportsContext";
import { useAuth } from "../context/AuthContext";
import UrgensiBadge from "../components/UrgensiBadges";
import ReportDetailModal from "../components/ReportDetailModal";
import { formatRelatif } from "../utils/formatWaktu";

const FILTERS = [
  { id: "Semua", label: "Semua" },
  { id: "Perlu Verifikasi", label: "Perlu Verifikasi" },
  { id: "Menunggu", label: "Menunggu" },
  { id: "Sedang Diproses", label: "Sedang Diproses" },
  { id: "Selesai", label: "Selesai" },
];

function getStepIndex(report) {
  if (report.verifikasiPelapor?.status === "terkonfirmasi") return 4;
  if (report.status === "Selesai") return 3;
  if (report.status === "Sedang Diproses") return 2;
  return 1;
}

function Dashboard({ selectedReportId, onSelectReport }) {
  const { reports } = useReports();
  const { user } = useAuth() || {};
  const [filter, setFilter] = useState("Semua");
  const [localDetailId, setLocalDetailId] = useState(null);

  const activeDetailId = selectedReportId ?? localDetailId;
  const openDetail = (id) => {
    if (onSelectReport) onSelectReport(id);
    else setLocalDetailId(id);
  };
  const closeDetail = () => {
    if (onSelectReport) onSelectReport(null);
    else setLocalDetailId(null);
  };

  const totalLaporan = reports.length;
  const menunggu = reports.filter((r) => r.status === "Menunggu").length;
  const diproses = reports.filter((r) => r.status === "Sedang Diproses").length;
  const selesai = reports.filter((r) => r.status === "Selesai").length;

  const perluVerifikasi = reports.filter(
    (r) =>
      r.status === "Selesai" &&
      r.buktiSelesai &&
      r.verifikasiPelapor?.status === "menunggu"
  );

  const laporanTerurut = [...reports].sort((a, b) => b.id - a.id);
  const laporanTampil = laporanTerurut.filter((report) => {
    if (filter === "Semua") return true;
    if (filter === "Perlu Verifikasi") {
      return (
        report.status === "Selesai" &&
        report.buktiSelesai &&
        report.verifikasiPelapor?.status === "menunggu"
      );
    }
    return report.status === filter;
  });

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <h1>Dashboard Benahin</h1>
        <p>
          Pantau laporan, timeline perbaikan real-time, dan verifikasi foto sebelum-sesudah untuk fasilitas{" "}
          <strong>Fakultas MIPA</strong>.
        </p>
      </header>

      {perluVerifikasi.length > 0 && (
        <section className="dashboard-verify-callout">
          <div>
            <strong>
              {perluVerifikasi.length} laporan menunggu konfirmasi Before-After Anda
            </strong>
            <p>
              Periksa perbandingan foto sebelum & sesudah perbaikan untuk memastikan kerusakan benar-benar telah teratasi.
            </p>
          </div>
          <button
            type="button"
            className="btn-callout-verify"
            onClick={() => openDetail(perluVerifikasi[0].id)}
          >
            Verifikasi Sekarang
          </button>
        </section>
      )}

      <section className="dashboard-stats">
        <article className="stat-card">
          <p>Total Laporan</p>
          <h2>{totalLaporan}</h2>
        </article>

        <article className="stat-card">
          <p>Menunggu</p>
          <h2>{menunggu}</h2>
        </article>

        <article className="stat-card">
          <p>Sedang Diproses</p>
          <h2>{diproses}</h2>
        </article>

        <article className="stat-card">
          <p>Selesai</p>
          <h2>{selesai}</h2>
        </article>
      </section>

      <section className="dashboard-recent">
        <div className="dashboard-recent-head">
          <h2>Daftar & Tracking Laporan</h2>
          <div className="dashboard-filter-row">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`dash-filter-chip ${filter === f.id ? "active" : ""}`}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
                {f.id === "Perlu Verifikasi" && perluVerifikasi.length > 0
                  ? ` (${perluVerifikasi.length})`
                  : ""}
              </button>
            ))}
          </div>
        </div>

        {laporanTampil.length === 0 ? (
          <p className="dashboard-empty">
            Tidak ada laporan untuk filter ini.
          </p>
        ) : (
          <div className="report-list">
            {laporanTampil.map((report) => {
              const stepIdx = getStepIndex(report);
              const latestEvent =
                report.timeline?.[report.timeline.length - 1] || null;
              const isAwaitingVerify =
                report.status === "Selesai" &&
                report.buktiSelesai &&
                report.verifikasiPelapor?.status === "menunggu";
              const isVerified =
                report.verifikasiPelapor?.status === "terkonfirmasi";
              const isRejected =
                report.verifikasiPelapor?.status === "ditolak";
              const isMine =
                user &&
                ((report.pelaporUsername &&
                  report.pelaporUsername.toLowerCase() ===
                    user.username?.toLowerCase()) ||
                  report.namaPelapor?.toLowerCase() ===
                    user.name?.toLowerCase());

              return (
                <article className="report-item" key={report.id}>
                  <div className="report-item-main">
                    <div className="report-item-title-row">
                      <h3>{report.deskripsi}</h3>
                      {isMine && <span className="mine-tag">Laporan Anda</span>}
                      <UrgensiBadge report={report} />
                    </div>

                    <p>
                      {report.fakultas || "Fakultas MIPA"} · {report.gedung} ·{" "}
                      <strong>{report.ruangan}</strong> ({report.jenisBarang || report.kategori})
                    </p>

                    <div className="report-item-meta">
                      <small>{report.tanggal}</small>
                      {report.status === "Sedang Diproses" &&
                        report.estimasiSelesai && (
                          <small className="dashboard-estimasi">
                            · ⏱ Estimasi siap: {report.estimasiSelesai}
                          </small>
                        )}
                      {isAwaitingVerify && (
                        <small className="dashboard-verify-pending">
                          · Perlu Verifikasi Before-After
                        </small>
                      )}
                      {isVerified && (
                        <small className="dashboard-proof-tag">
                          · ✓ Terverifikasi Selesai
                        </small>
                      )}
                      {isRejected && (
                        <small className="dashboard-reopen-tag">
                          · ↺ Perbaikan Ulang Diminta
                        </small>
                      )}
                    </div>

                    {/* Mini progress stepper */}
                    <div className="mini-stepper" aria-label="Progres laporan">
                      <span className={stepIdx >= 1 ? "done" : ""}>
                        1. Diterima
                      </span>
                      <span className={stepIdx >= 2 ? "done" : ""}>
                        2. Diperbaiki
                      </span>
                      <span className={stepIdx >= 3 ? "done" : ""}>
                        3. Selesai
                      </span>
                      <span className={stepIdx >= 4 ? "done" : ""}>
                        4. Terverifikasi
                      </span>
                    </div>

                    {latestEvent && (
                      <small className="latest-timeline-note">
                        Update terakhir: <strong>{latestEvent.judul}</strong> (
                        {formatRelatif(latestEvent.waktu)})
                      </small>
                    )}
                  </div>

                  <div className="report-item-actions">
                    <span
                      className={`report-status status-${report.status
                        ?.toLowerCase()
                        .replace(/\s+/g, "-")}`}
                    >
                      {report.status}
                    </span>
                    <button
                      type="button"
                      className={`btn-report-detail ${
                        isAwaitingVerify ? "highlight" : ""
                      }`}
                      onClick={() => openDetail(report.id)}
                    >
                      {isAwaitingVerify
                        ? "Verifikasi Before-After"
                        : "Timeline & Bukti"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {activeDetailId !== null && (
        <ReportDetailModal reportId={activeDetailId} onClose={closeDetail} />
      )}
    </main>
  );
}

export default Dashboard;
