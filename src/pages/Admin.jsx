import { useState } from "react";
import { useReports } from "../context/ReportsContext";
import { STATUS } from "../constants";
import DenahModal from "../components/DenahModal";
import UrgensiBadge from "../components/UrgensiBadges";
import ReportDetailModal from "../components/ReportDetailModal";
import "./Admin.css";

const PRESET_ESTIMASI = ["1 Hari", "2-3 Hari", "1 Minggu", "2 Minggu"];

export default function Admin({ selectedReportId, onSelectReport }) {
  const { reports, updateStatus, deleteReport } = useReports();

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("Semua");
  const [editingReport, setEditingReport] = useState(null);
  const [modalStatus, setModalStatus] = useState("Menunggu");
  const [modalEstimasi, setModalEstimasi] = useState("");
  const [modalBukti, setModalBukti] = useState(null);
  const [modalCatatan, setModalCatatan] = useState("");
  const [modalError, setModalError] = useState("");
  const [saving, setSaving] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [denahReport, setDenahReport] = useState(null);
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

  // Filter laporan
  const filteredReports = reports.filter((r) => {
    const matchStatus = filterStatus === "Semua" || r.status === filterStatus;
    const q = search.toLowerCase();
    const matchQuery =
      !q ||
      r.namaPelapor?.toLowerCase().includes(q) ||
      r.fakultas?.toLowerCase().includes(q) ||
      r.gedung?.toLowerCase().includes(q) ||
      r.ruangan?.toLowerCase().includes(q) ||
      r.deskripsi?.toLowerCase().includes(q) ||
      r.kategori?.toLowerCase().includes(q) ||
      r.jenisBarang?.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  // Statistik ringkas
  const totalLaporan = reports.length;
  const menungguCount = reports.filter((r) => r.status === "Menunggu").length;
  const diprosesCount = reports.filter(
    (r) => r.status === "Sedang Diproses"
  ).length;
  const selesaiCount = reports.filter((r) => r.status === "Selesai").length;

  // Buka modal update status
  const handleOpenEdit = (report) => {
    setEditingReport(report);
    setModalStatus(report.status || "Menunggu");
    setModalEstimasi(report.estimasiSelesai || "");
    setModalBukti(report.buktiSelesai || null);
    setModalCatatan(report.catatanAdmin || "");
    setModalError("");
  };

  // Tutup modal
  const handleCloseEdit = () => {
    setEditingReport(null);
    setModalEstimasi("");
    setModalBukti(null);
    setModalCatatan("");
    setModalError("");
    setSaving(false);
  };

  // Upload foto bukti penyelesaian
  const handleBuktiUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setModalError("");
    const reader = new FileReader();
    reader.onloadend = () => {
      setModalBukti(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Simpan perubahan status
  const handleSaveStatus = async (e) => {
    e.preventDefault();
    if (!editingReport) return;

    if (modalStatus === "Sedang Diproses" && !modalEstimasi.trim()) {
      setModalError("Estimasi lama pengerjaan wajib diisi.");
      return;
    }

    if (modalStatus === "Selesai" && !modalBukti) {
      setModalError(
        "Wajib mengunggah foto bukti sesudah perbaikan sebelum menyelesaikan laporan."
      );
      return;
    }

    setSaving(true);
    setModalError("");
    try {
      await updateStatus(editingReport.id, modalStatus, {
        estimasiSelesai:
          modalStatus === "Sedang Diproses"
            ? modalEstimasi
            : editingReport.estimasiSelesai || "",
        buktiSelesai:
          modalStatus === "Selesai"
            ? modalBukti
            : editingReport.buktiSelesai || null,
        catatanAdmin: modalCatatan,
      });
      handleCloseEdit();
    } catch (err) {
      setModalError(err.message || "Gagal memperbarui status laporan.");
      setSaving(false);
    }
  };

  // Hapus laporan dengan konfirmasi
  const handleDelete = (id) => {
    if (window.confirm("Apakah Anda yakin ingin menghapus laporan ini?")) {
      deleteReport(id);
    }
  };

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div>
          <h1>Kelola Laporan (Admin)</h1>
          <p>
            Verifikasi laporan kerusakan fasilitas, kirim pembaruan status real-time, dan wajib unggah foto bukti sesudah perbaikan.
          </p>
        </div>
      </header>

      {/* Kartu Ringkasan Admin */}
      <section className="admin-stat-cards">
        <button
          type="button"
          className={`admin-stat-card ${filterStatus === "Semua" ? "active" : ""}`}
          onClick={() => setFilterStatus("Semua")}
        >
          <span className="stat-label">Total Laporan</span>
          <span className="stat-value">{totalLaporan}</span>
        </button>

        <button
          type="button"
          className={`admin-stat-card status-menunggu ${
            filterStatus === "Menunggu" ? "active" : ""
          }`}
          onClick={() => setFilterStatus("Menunggu")}
        >
          <span className="stat-label">Menunggu</span>
          <span className="stat-value">{menungguCount}</span>
        </button>

        <button
          type="button"
          className={`admin-stat-card status-diproses ${
            filterStatus === "Sedang Diproses" ? "active" : ""
          }`}
          onClick={() => setFilterStatus("Sedang Diproses")}
        >
          <span className="stat-label">Sedang Diproses</span>
          <span className="stat-value">{diprosesCount}</span>
        </button>

        <button
          type="button"
          className={`admin-stat-card status-selesai ${
            filterStatus === "Selesai" ? "active" : ""
          }`}
          onClick={() => setFilterStatus("Selesai")}
        >
          <span className="stat-label">Selesai</span>
          <span className="stat-value">{selesaiCount}</span>
        </button>
      </section>

      {/* Kontrol Pencarian & Filter */}
      <section className="admin-toolbar">
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Cari pelapor, fakultas, gedung, ruangan, atau deskripsi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              className="clear-search"
              onClick={() => setSearch("")}
              type="button"
            >
              ✕
            </button>
          )}
        </div>

        <div className="filter-chips">
          <span className="filter-label">Status:</span>
          {["Semua", ...STATUS].map((st) => (
            <button
              key={st}
              type="button"
              className={`filter-chip ${filterStatus === st ? "active" : ""}`}
              onClick={() => setFilterStatus(st)}
            >
              {st}
            </button>
          ))}
        </div>
      </section>

      {/* Daftar / Tabel Laporan */}
      <section className="admin-table-container">
        {filteredReports.length === 0 ? (
          <div className="admin-empty">
            <p>Tidak ada laporan yang sesuai dengan pencarian atau filter.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Pelapor</th>
                  <th>Lokasi</th>
                  <th>Kategori & Kerusakan</th>
                  <th>Before</th>
                  <th>Status & Verifikasi</th>
                  <th>Estimasi & After</th>
                  <th style={{ textAlign: "center" }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.map((report) => {
                  const verifStatus = report.verifikasiPelapor?.status;
                  return (
                    <tr key={report.id}>
                      <td>
                        <span className="report-date">
                          {report.tanggal || "-"}
                        </span>
                      </td>
                      <td>
                        <strong className="reporter-name">
                          {report.namaPelapor}
                        </strong>
                      </td>
                      <td>
                        <div className="location-info">
                          <small className="location-faculty">
                            {report.fakultas || "Fakultas MIPA"}
                          </small>
                          <span>{report.gedung}</span>
                          <small>{report.ruangan}</small>
                          <button
                            type="button"
                            className="btn-lihat-denah"
                            onClick={() => setDenahReport(report)}
                          >
                            Lihat Denah
                          </button>
                        </div>
                      </td>
                      <td className="desc-cell">
                        <span className="category-pill">
                          {report.jenisBarang || report.kategori}
                        </span>
                        <UrgensiBadge report={report} />
                        <p className="report-desc">{report.deskripsi}</p>
                      </td>
                      <td>
                        {report.foto ? (
                          <button
                            type="button"
                            className="thumb-btn"
                            onClick={() =>
                              setPreviewImage({
                                url: report.foto,
                                title: `Foto Sebelum Perbaikan: ${report.deskripsi}`,
                              })
                            }
                            title="Lihat foto kerusakan (Before)"
                          >
                            <img
                              src={report.foto}
                              alt="Before"
                              className="table-thumb"
                            />
                            <span>Before</span>
                          </button>
                        ) : (
                          <span className="no-photo">Tidak ada foto</span>
                        )}
                      </td>
                      <td>
                        <div className="status-stack">
                          <span
                            className={`status-badge status-${report.status
                              ?.toLowerCase()
                              .replace(/\s+/g, "-")}`}
                          >
                            {report.status}
                          </span>
                          {report.status === "Selesai" &&
                            verifStatus === "terkonfirmasi" && (
                              <span className="verif-pill verif-ok">
                                ✓ Terverifikasi Pelapor
                              </span>
                            )}
                          {report.status === "Selesai" &&
                            verifStatus === "menunggu" && (
                              <span className="verif-pill verif-wait">
                                ⏳ Menunggu Verifikasi
                              </span>
                            )}
                          {verifStatus === "ditolak" && (
                            <span className="verif-pill verif-reject">
                              ↺ Perbaikan Ulang Diminta
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        {report.status === "Sedang Diproses" && (
                          <div className="progress-info">
                            <span className="estimasi-badge">
                              ⏱{" "}
                              {report.estimasiSelesai
                                ? report.estimasiSelesai
                                : "Estimasi belum ditentukan"}
                            </span>
                            {verifStatus === "ditolak" &&
                              report.verifikasiPelapor?.catatan && (
                                <small className="admin-notes-warn">
                                  Alasan pelapor: &ldquo;
                                  {report.verifikasiPelapor.catatan}&rdquo;
                                </small>
                              )}
                          </div>
                        )}
                        {report.status === "Selesai" && (
                          <div className="completed-info">
                            {report.buktiSelesai ? (
                              <button
                                type="button"
                                className="thumb-btn proof-btn"
                                onClick={() =>
                                  setPreviewImage({
                                    url: report.buktiSelesai,
                                    title: `Foto Sesudah Perbaikan: ${report.deskripsi}`,
                                  })
                                }
                                title="Lihat foto bukti perbaikan (After)"
                              >
                                <img
                                  src={report.buktiSelesai}
                                  alt="After"
                                  className="table-thumb"
                                />
                                <span>✓ After</span>
                              </button>
                            ) : (
                              <span className="no-proof">
                                Belum ada foto bukti
                              </span>
                            )}
                            {report.catatanAdmin && (
                              <small className="admin-notes">
                                &ldquo;{report.catatanAdmin}&rdquo;
                              </small>
                            )}
                          </div>
                        )}
                        {report.status === "Menunggu" && (
                          <span className="queue-info">
                            Menunggu diverifikasi admin
                          </span>
                        )}
                      </td>
                      <td className="action-cell">
                        <button
                          type="button"
                          className="btn-detail-table"
                          onClick={() => openDetail(report.id)}
                          title="Lihat timeline & perbandingan before-after"
                        >
                          Timeline
                        </button>
                        <button
                          type="button"
                          className="btn-update-status"
                          onClick={() => handleOpenEdit(report)}
                        >
                          Perbarui Status
                        </button>
                        <button
                          type="button"
                          className="btn-delete"
                          onClick={() => handleDelete(report.id)}
                          title="Hapus laporan"
                        >
                          🗑
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal Update Status & Bukti Selesai / Estimasi */}
      {editingReport && (
        <div className="modal-overlay" onClick={handleCloseEdit}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Perbarui Status Laporan #{editingReport.id}</h3>
              <button
                className="modal-close-btn"
                onClick={handleCloseEdit}
                type="button"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveStatus} className="modal-form">
              <div className="modal-summary">
                <p>
                  <strong>Pelapor:</strong> {editingReport.namaPelapor} (
                  {editingReport.fakultas || "Fakultas MIPA"} ·{" "}
                  {editingReport.gedung} - {editingReport.ruangan})
                </p>
                <p>
                  <strong>Masalah:</strong> {editingReport.deskripsi}
                </p>
              </div>

              {modalError && (
                <div className="modal-error-banner">{modalError}</div>
              )}

              {/* Pilihan Status */}
              <div className="form-group">
                <label>Status Penanganan</label>
                <div className="status-selector">
                  {STATUS.map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`status-choice-btn status-choice-${st
                        .toLowerCase()
                        .replace(/\s+/g, "-")} ${
                        modalStatus === st ? "active" : ""
                      }`}
                      onClick={() => {
                        setModalStatus(st);
                        setModalError("");
                      }}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Form Khusus: Sedang Diproses -> Estimasi Waktu */}
              {modalStatus === "Sedang Diproses" && (
                <div className="conditional-section section-diproses">
                  <label htmlFor="estimasi-input">
                    Estimasi Lama Pengerjaan Sampai Siap{" "}
                    <span className="required">*</span>
                  </label>
                  <p className="input-hint">
                    Pelapor akan langsung menerima notifikasi real-time mengenai estimasi perbaikan ini.
                  </p>

                  <div className="preset-buttons">
                    {PRESET_ESTIMASI.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        className={`btn-preset ${
                          modalEstimasi === preset ? "selected" : ""
                        }`}
                        onClick={() => setModalEstimasi(preset)}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <input
                    id="estimasi-input"
                    type="text"
                    placeholder="Contoh: 2-3 Hari, 1 Minggu, atau tanggal tertentu"
                    value={modalEstimasi}
                    onChange={(e) => setModalEstimasi(e.target.value)}
                    required
                  />
                </div>
              )}

              {/* Form Khusus: Selesai -> Wajib Bukti Foto Sesudah Perbaikan */}
              {modalStatus === "Selesai" && (
                <div className="conditional-section section-selesai">
                  <label>
                    Wajib Upload Foto Sesudah Perbaikan (After){" "}
                    <span className="required">*</span>
                  </label>
                  <p className="input-hint">
                    Pelapor akan membandingkan foto sebelum & sesudah perbaikan untuk mengonfirmasi bahwa kerusakan benar-benar ditangani.
                  </p>

                  {editingReport.foto && (
                    <div className="before-mini-preview">
                      <span>Foto Sebelum (Before):</span>
                      <img
                        src={editingReport.foto}
                        alt="Foto sebelum perbaikan"
                      />
                    </div>
                  )}

                  <div className="proof-upload-area">
                    <input
                      id="proof-file"
                      type="file"
                      accept="image/*"
                      onChange={handleBuktiUpload}
                      className="proof-file-input"
                    />
                    <label htmlFor="proof-file" className="proof-upload-label">
                      📷{" "}
                      {modalBukti
                        ? "Ganti Foto Sesudah Perbaikan"
                        : "Pilih Foto Sesudah Perbaikan (Wajib)"}
                    </label>

                    {modalBukti && (
                      <div className="proof-preview-wrapper">
                        <img
                          src={modalBukti}
                          alt="Preview Bukti Selesai"
                          className="proof-preview-img"
                        />
                        <button
                          type="button"
                          className="btn-remove-photo"
                          onClick={() => setModalBukti(null)}
                        >
                          Hapus Foto
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Catatan Admin / Teknisi */}
              <div className="form-group">
                <label htmlFor="catatan-admin">
                  Catatan Admin / Teknisi (Opsional)
                </label>
                <textarea
                  id="catatan-admin"
                  rows="3"
                  placeholder="Catatan tambahan pengerjaan atau keterangan komponen yang diganti..."
                  value={modalCatatan}
                  onChange={(e) => setModalCatatan(e.target.value)}
                />
              </div>

              {/* Aksi Tombol */}
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={handleCloseEdit}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn-save"
                  disabled={saving}
                >
                  {saving ? "Menyimpan..." : "Simpan & Kirim Notifikasi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Denah Lokasi Laporan */}
      {denahReport && (
        <DenahModal
          report={denahReport}
          semuaLaporan={reports}
          onClose={() => setDenahReport(null)}
        />
      )}

      {/* Modal Detail Timeline & Before-After */}
      {activeDetailId !== null && (
        <ReportDetailModal reportId={activeDetailId} onClose={closeDetail} />
      )}

      {/* Modal Zoom Gambar */}
      {previewImage && (
        <div
          className="modal-overlay image-preview-modal"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="image-preview-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="image-preview-header">
              <h4>{previewImage.title}</h4>
              <button type="button" onClick={() => setPreviewImage(null)}>
                ✕
              </button>
            </div>
            <div className="image-preview-body">
              <img src={previewImage.url} alt={previewImage.title} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
