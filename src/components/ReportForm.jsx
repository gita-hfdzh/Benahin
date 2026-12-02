import { useState } from "react";
import { KATEGORI, FAKULTAS_LOKASI, BARANG, URGENSI } from "../constants";
import { useAuth } from "../context/AuthContext";
import { useReports } from "../context/ReportsContext";
import {
  hitungUrgensi,
  cariBarang,
  getGedungByFakultas,
  getLantaiByGedung,
  getRuanganByLantai,
  isReportOwner,
} from "../utils/lokasi";
import { cariLaporanDuplikat } from "../../shared/duplikat";
import "./ReportForm.css";

function buatFormAwal(namaPelapor = "") {
  const fak = FAKULTAS_LOKASI[0];
  const ged = fak.gedung[0];
  const lan = ged.lantai[0];
  return {
    namaPelapor,
    fakultas: fak.nama,
    gedung: ged.nama,
    lantai: lan.lantai,
    ruangan: lan.ruangan[0],
    kategori: KATEGORI[0],
    jenisBarang: BARANG[KATEGORI[0]][0].nama,
    deskripsi: "",
  };
}

function isSudahMengikuti(report, user) {
  if (!report || !user) return false;
  if (isReportOwner(report, user)) return true;
  const uname = String(user.username || "").trim().toLowerCase();
  const uFullName = String(user.name || "").trim().toLowerCase();
  return (report.pengikut || []).some(
    (f) =>
      (uname && String(f.username || "").toLowerCase() === uname) ||
      (uFullName && String(f.name || "").toLowerCase() === uFullName)
  );
}

export default function ReportForm({ onSubmit, onSubmitted }) {
  const { user } = useAuth() || {};
  const { reports = [], followReport } = useReports() || {};
  const [form, setForm] = useState(() => buatFormAwal(user?.name || ""));
  const [foto, setFoto] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [followingId, setFollowingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const daftarGedung = getGedungByFakultas(form.fakultas);
  const daftarLantai = getLantaiByGedung(form.gedung, form.fakultas);
  const daftarRuangan = getRuanganByLantai(
    form.gedung,
    form.lantai,
    form.fakultas
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFeedback(null);

    if (name === "fakultas") {
      const geds = getGedungByFakultas(value);
      const ged = geds[0];
      const lan = ged?.lantai[0];
      setForm({
        ...form,
        fakultas: value,
        gedung: ged?.nama || "",
        lantai: lan?.lantai ?? "",
        ruangan: lan?.ruangan[0] || "",
      });
      return;
    }

    if (name === "gedung") {
      const lans = getLantaiByGedung(value, form.fakultas);
      const lan = lans[0];
      setForm({
        ...form,
        gedung: value,
        lantai: lan?.lantai ?? "",
        ruangan: lan?.ruangan[0] || "",
      });
      return;
    }

    if (name === "lantai") {
      const lantaiNum = Number(value);
      const ruangs = getRuanganByLantai(form.gedung, lantaiNum, form.fakultas);
      setForm({
        ...form,
        lantai: lantaiNum,
        ruangan: ruangs[0] || "",
      });
      return;
    }

    if (name === "kategori") {
      setForm({ ...form, kategori: value, jenisBarang: BARANG[value][0].nama });
      return;
    }

    setForm({ ...form, [name]: value });
  };

  const handleFoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setFoto(null);
      return;
    }
    setFeedback(null);
    const reader = new FileReader();
    reader.onloadend = () => setFoto(reader.result);
    reader.readAsDataURL(file);
  };

  const handleHapusFoto = () => {
    setFoto(null);
    const fileInput = document.getElementById("foto");
    if (fileInput) fileInput.value = "";
  };

  const barang = cariBarang(form.kategori, form.jenisBarang);
  const terdampak = barang ? barang.terdampak : 1;
  const urgensi = hitungUrgensi(terdampak);

  const { exactMatch, relatedActive } = cariLaporanDuplikat(reports, form);

  const handleFollow = async (reportId) => {
    if (!followReport) return;
    setFollowingId(reportId);
    setFeedback(null);
    try {
      const res = await followReport(reportId);
      setFeedback({
        type: "success",
        text: res?.alreadyFollowing
          ? "Anda sudah mengikuti laporan tersebut. Perkembangan status dapat dipantau di Dashboard."
          : "Berhasil ikut memantau laporan! Anda akan mendapat notifikasi real-time saat status perbaikan diperbarui.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Gagal bergabung memantau laporan.",
      });
    } finally {
      setFollowingId(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (exactMatch) return;
    if (!foto) {
      setFeedback({
        type: "error",
        text: "Foto bukti kerusakan wajib dilampirkan sebelum mengirim laporan.",
      });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const created = await onSubmit({
        ...form,
        lantai: Number(form.lantai),
        terdampak,
        urgensi,
        foto,
        pelaporUsername: user?.username || "",
      });
      setForm(buatFormAwal(user?.name || ""));
      setFoto(null);
      const fileInput = document.getElementById("foto");
      if (fileInput) fileInput.value = "";
      setFeedback({
        type: "success",
        text: "Laporan berhasil dikirim! Perkembangan status dapat dipantau secara real-time di Dashboard.",
      });
      if (onSubmitted && created) {
        onSubmitted(created);
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Gagal mengirim laporan. Silakan coba lagi.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="report-page">
      <header className="report-page-header">
        <h1>Lapor Kerusakan</h1>
        <p>
          Laporkan kerusakan fasilitas kampus sesuai fakultas, gedung, dan ruangan agar segera ditangani teknisi.
        </p>
      </header>

      <form className="report-form-panel" onSubmit={handleSubmit}>
        {feedback && (
          <div className={`form-feedback form-feedback-${feedback.type}`}>
            {feedback.text}
          </div>
        )}

        <div className="field">
          <label htmlFor="namaPelapor">Nama pelapor</label>
          <input
            id="namaPelapor"
            name="namaPelapor"
            value={form.namaPelapor}
            onChange={handleChange}
            required
          />
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label htmlFor="fakultas">Fakultas</label>
            <select
              id="fakultas"
              name="fakultas"
              value={form.fakultas}
              onChange={handleChange}
            >
              {FAKULTAS_LOKASI.map((f) => (
                <option key={f.id} value={f.nama}>
                  {f.nama}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="gedung">Gedung</label>
            <select
              id="gedung"
              name="gedung"
              value={form.gedung}
              onChange={handleChange}
            >
              {daftarGedung.map((g) => (
                <option key={g.nama} value={g.nama}>
                  {g.nama}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label htmlFor="lantai">Lantai / Area</label>
            <select
              id="lantai"
              name="lantai"
              value={form.lantai}
              onChange={handleChange}
            >
              {daftarLantai.map((l) => (
                <option key={l.lantai} value={l.lantai}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="ruangan">Ruangan</label>
            <select
              id="ruangan"
              name="ruangan"
              value={form.ruangan}
              onChange={handleChange}
            >
              {daftarRuangan.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field-grid-2">
          <div className="field">
            <label htmlFor="kategori">Kategori barang</label>
            <select
              id="kategori"
              name="kategori"
              value={form.kategori}
              onChange={handleChange}
            >
              {KATEGORI.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="jenisBarang">Jenis barang</label>
            <select
              id="jenisBarang"
              name="jenisBarang"
              value={form.jenisBarang}
              onChange={handleChange}
            >
              {BARANG[form.kategori].map((b) => (
                <option key={b.nama}>{b.nama}</option>
              ))}
            </select>
          </div>
        </div>

        <small className="urgensi-info">
          Perkiraan terdampak: {terdampak} orang. Urgensi otomatis:{" "}
          <strong style={{ color: URGENSI[urgensi].warna }}>{urgensi}</strong>
        </small>

        {/* Peringatan Duplikat Ketat */}
        {exactMatch && (
          <div className="duplicate-alert-box" role="alert">
            <div className="duplicate-alert-header">
              <strong>Laporan yang Sama Sudah Aktif</strong>
              <span
                className={`status-badge status-${exactMatch.status
                  ?.toLowerCase()
                  .replace(/\s+/g, "-")}`}
              >
                {exactMatch.status}
              </span>
            </div>
            <p className="duplicate-alert-desc">
              <strong>{exactMatch.gedung} · {exactMatch.ruangan}</strong> ({exactMatch.jenisBarang || exactMatch.kategori}): &ldquo;{exactMatch.deskripsi}&rdquo;
            </p>
            <small className="duplicate-alert-meta">
              Dilaporkan oleh {exactMatch.namaPelapor} pada {exactMatch.tanggal}
              {exactMatch.estimasiSelesai
                ? ` · Estimasi: ${exactMatch.estimasiSelesai}`
                : ""}
              {(exactMatch.pengikut?.length || 0) > 0
                ? ` · +${exactMatch.pengikut.length} pelapor ikut memantau`
                : ""}
            </small>

            <div className="duplicate-alert-actions">
              {isSudahMengikuti(exactMatch, user) ? (
                <span className="duplicate-already-tag">
                  ✓ Anda sudah terdaftar memantau laporan ini di Dashboard
                </span>
              ) : (
                <button
                  type="button"
                  className="btn-follow-report"
                  disabled={followingId === exactMatch.id}
                  onClick={() => handleFollow(exactMatch.id)}
                >
                  {followingId === exactMatch.id
                    ? "Memproses..."
                    : "Ikut Pantau Laporan Ini (Tanpa Duplikat)"}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Info laporan aktif lain untuk barang multi-unit di ruangan yang sama */}
        {!exactMatch && relatedActive.length > 0 && (
          <div className="duplicate-hint-box">
            <strong>
              Info: Terdapat {relatedActive.length} laporan aktif untuk{" "}
              {form.jenisBarang} di {form.ruangan}
            </strong>
            <p>
              Jika unit yang bermasalah sama, klik <em>Ikut Pantau</em> agar tidak terjadi laporan duplikat. Jika unitnya berbeda, silakan lanjutkan mengisi deskripsi spesifik.
            </p>
            <ul className="duplicate-hint-list">
              {relatedActive.map((item) => (
                <li key={item.id}>
                  <div>
                    <span>&ldquo;{item.deskripsi}&rdquo;</span>
                    <small>
                      Status: {item.status} · Pelapor: {item.namaPelapor}
                    </small>
                  </div>
                  {isSudahMengikuti(item, user) ? (
                    <span className="duplicate-already-tag">✓ Dipantau</span>
                  ) : (
                    <button
                      type="button"
                      className="btn-follow-mini"
                      disabled={followingId === item.id}
                      onClick={() => handleFollow(item.id)}
                    >
                      {followingId === item.id ? "..." : "Ikut Pantau"}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="field">
          <label htmlFor="deskripsi">Deskripsi kerusakan</label>
          <textarea
            id="deskripsi"
            name="deskripsi"
            placeholder="Jelaskan detail kerusakan di ruangan tersebut..."
            value={form.deskripsi}
            onChange={handleChange}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="foto">
            Foto bukti kerusakan (Sebelum Perbaikan)
            <span className="required-mark">*</span>
          </label>
          <input
            id="foto"
            type="file"
            accept="image/*"
            onChange={handleFoto}
            required
          />
          <small className="field-hint">
            Wajib dilampirkan sebagai bukti laporan dan pembanding (Before) saat verifikasi hasil perbaikan.
          </small>
          {foto && (
            <div className="foto-preview-wrap">
              <img src={foto} alt="Preview bukti kerusakan" />
              <button
                type="button"
                className="btn-remove-foto"
                onClick={handleHapusFoto}
              >
                Hapus Foto
              </button>
            </div>
          )}
        </div>

        <div className="report-form-actions">
          <button type="submit" disabled={submitting || Boolean(exactMatch)}>
            {submitting
              ? "Mengirim Laporan..."
              : exactMatch
                ? "Laporan Serupa Sudah Ada"
                : "Kirim Laporan"}
          </button>
        </div>
      </form>
    </div>
  );
}
