import { useEffect, useState } from "react";
import { useReports } from "../context/ReportsContext";
import ReportInlineDetails from "../components/ReportInlineDetails";

function Dashboard({ selectedReportId, onSelectReport }) {
  const { reports } = useReports();
  const [expandedId, setExpandedId] = useState(null);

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

  const laporanTerbaru = [...reports]
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
    .slice(0, 8);

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <h1>Dashboard Benahin</h1>
        <p>
          Pantau laporan dan kondisi fasilitas kampus dalam satu tempat.
        </p>
      </header>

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
        <h2>Laporan Terbaru</h2>

        {laporanTerbaru.length === 0 ? (
          <p>Belum ada laporan fasilitas.</p>
        ) : (
          <div className="report-list">
            {laporanTerbaru.map((report) => {
              const isExpanded = activeExpandedId === report.id;
              const awaitingVerify =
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
                      <h3>{report.deskripsi}</h3>
                      <p>
                        {report.fakultas || "Fakultas MIPA"} · {report.gedung} ·{" "}
                        {report.ruangan}
                      </p>
                      <div className="report-item-meta">
                        <small>{report.tanggal}</small>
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
