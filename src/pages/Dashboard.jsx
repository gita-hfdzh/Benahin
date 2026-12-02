import { useEffect, useState } from "react";
import { useReports } from "../context/ReportsContext";
import { useAuth } from "../context/AuthContext";
import { STATUS, URUTAN_URGENSI } from "../constants";
import { getDampak, isReportOwner } from "../utils/lokasi";
import UrgensiBadge from "../components/UrgensiBadges";
import ReportInlineDetails from "../components/ReportInlineDetails";

const STATUS_FILTERS = ["Semua", ...STATUS, "Perlu Verifikasi"];

function Dashboard({ selectedReportId, onSelectReport }) {
  const { reports, loading } = useReports();
  const { user } = useAuth() || {};
  const [expandedId, setExpandedId] = useState(null);
  const [filterStatus, setFilterStatus] = useState("Semua");
  const [filterUrgensi, setFilterUrgensi] = useState("Semua");

  const activeExpandedId = selectedReportId ?? expandedId;

  useEffect(() => {
    if (!selectedReportId) return;
    const el = document.getElementById(`dashboard-report-${selectedReportId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [selectedReportId]);

  const toggleExpand = (id) => {
    if (onSelectReport) {
      onSelectReport(activeExpandedId === id ? null : id);
    } else {
      setExpandedId((prev) => (prev === id ? null : id));
    }
  };

  const totalLaporan = reports.length;
  const menunggu = reports.filter((r) => r.status === "Menunggu").length;
  const diproses = reports.filter(
    (r) => r.status === "Sedang Diproses"
  ).length;
  const selesai = reports.filter((r) => r.status === "Selesai").length;

  const laporanTerurut = [...reports].sort(
    (a, b) =>
      (b.tanggal || "").localeCompare(a.tanggal || "") || b.id - a.id
  );

  const laporanTampil = laporanTerurut.filter((report) => {
    const matchStatus =
      filterStatus === "Semua"
        ? true
        : filterStatus === "Perlu Verifikasi"
          ? report.status === "Selesai" &&
            Boolean(report.buktiSelesai) &&
            report.verifikasiPelapor?.status === "menunggu" &&
            isReportOwner(report, user)
          : report.status === filterStatus;

    const { urgensi } = getDampak(report);
    const matchUrgensi =
      filterUrgensi === "Semua" || urgensi === filterUrgensi;

    return matchStatus && matchUrgensi;
  });

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <h1>Dashboard Benahin</h1>
        <p>
          Pantau laporan dan kondisi fasilitas kampus dalam satu tempat.
        </p>
      </header>

      <section className="dashboard-stats">
        <button
          type="button"
          className={`stat-card stat-card-btn ${
            filterStatus === "Semua" ? "active" : ""
          }`}
          onClick={() => setFilterStatus("Semua")}
        >
          <p>Total Laporan</p>
          <h2>{totalLaporan}</h2>
        </button>

        <button
          type="button"
          className={`stat-card stat-card-btn ${
            filterStatus === "Menunggu" ? "active" : ""
          }`}
          onClick={() => setFilterStatus("Menunggu")}
        >
          <p>Menunggu</p>
          <h2>{menunggu}</h2>
        </button>

        <button
          type="button"
          className={`stat-card stat-card-btn ${
            filterStatus === "Sedang Diproses" ? "active" : ""
          }`}
          onClick={() => setFilterStatus("Sedang Diproses")}
        >
          <p>Sedang Diproses</p>
          <h2>{diproses}</h2>
        </button>

        <button
          type="button"
          className={`stat-card stat-card-btn ${
            filterStatus === "Selesai" ? "active" : ""
          }`}
          onClick={() => setFilterStatus("Selesai")}
        >
          <p>Selesai</p>
          <h2>{selesai}</h2>
        </button>
      </section>

      <section className="dashboard-recent">
        <div className="dashboard-recent-header">
          <h2>Laporan Terbaru</h2>

          <div className="dashboard-filters">
            <div className="dashboard-filter-group">
              <span className="dashboard-filter-label">Status:</span>
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`dashboard-filter-chip ${
                    filterStatus === st ? "active" : ""
                  }`}
                  onClick={() => setFilterStatus(st)}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="dashboard-filter-group">
              <span className="dashboard-filter-label">Urgensi:</span>
              {["Semua", ...URUTAN_URGENSI].map((u) => (
                <button
                  key={u}
                  type="button"
                  className={`dashboard-filter-chip ${
                    filterUrgensi === u ? "active" : ""
                  }`}
                  onClick={() => setFilterUrgensi(u)}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading && reports.length === 0 ? (
          <p className="dashboard-empty">Memuat laporan fasilitas...</p>
        ) : laporanTampil.length === 0 ? (
          <p className="dashboard-empty">
            Tidak ada laporan yang sesuai dengan filter yang dipilih.
          </p>
        ) : (
          <div className="report-list">
            {laporanTampil.map((report) => {
              const isExpanded = activeExpandedId === report.id;
              const isOwner = isReportOwner(report, user);
              const awaitingVerify =
                isOwner &&
                report.status === "Selesai" &&
                report.buktiSelesai &&
                report.verifikasiPelapor?.status === "menunggu";
              const isVerified =
                report.verifikasiPelapor?.status === "terkonfirmasi";

              return (
                <article
                  className={`report-item report-item-block ${
                    isExpanded ? "is-expanded" : ""
                  }`}
                  id={`dashboard-report-${report.id}`}
                  key={report.id}
                >
                  <div className="report-item-row">
                    <div>
                      <div className="report-item-title">
                        <h3>{report.deskripsi}</h3>
                        <UrgensiBadge report={report} />
                      </div>
                      <p>
                        {report.fakultas || "Fakultas MIPA"} · {report.gedung} ·{" "}
                        {report.ruangan}
                      </p>
                      <div className="report-item-meta">
                        <small>{report.tanggal}</small>
                        {(report.pengikut?.length || 0) > 0 && (
                          <small>
                            · +{report.pengikut.length} pelapor ikut memantau
                          </small>
                        )}
                        {report.status === "Sedang Diproses" &&
                          report.estimasiSelesai && (
                            <small className="dashboard-estimasi">
                              · Estimasi siap: {report.estimasiSelesai}
                            </small>
                          )}
                        {report.status === "Selesai" && report.buktiSelesai && (
                          <small className="dashboard-proof-tag">
                            ·{" "}
                            {isVerified
                              ? "Terverifikasi pelapor"
                              : "Bukti perbaikan tersedia"}
                          </small>
                        )}
                      </div>
                    </div>

                    <div className="report-item-right">
                      <span
                        className={`report-status status-${report.status
                          ?.toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {report.status}
                      </span>
                      <button
                        type="button"
                        className={`btn-inline-toggle ${
                          awaitingVerify ? "needs-verify" : ""
                        }`}
                        onClick={() => toggleExpand(report.id)}
                      >
                        {isExpanded
                          ? "Tutup"
                          : awaitingVerify
                            ? "Verifikasi Before-After"
                            : "Timeline & Bukti"}
                      </button>
                    </div>
                  </div>

                  {isExpanded && <ReportInlineDetails report={report} />}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default Dashboard;
