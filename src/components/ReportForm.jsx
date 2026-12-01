import { useState } from "react";
import { KATEGORI, FAKULTAS_LOKASI, BARANG, URGENSI } from "../constants";
import { useAuth } from "../context/AuthContext";
import {
  hitungUrgensi,
  cariBarang,
  getGedungByFakultas,
  getLantaiByGedung,
  getRuanganByLantai,
} from "../utils/lokasi";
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

export default function ReportForm({ onSubmit, onSubmitted }) {
  const { user } = useAuth() || {};
  const [form, setForm] = useState(() => buatFormAwal(user?.name || ""));
  const [foto, setFoto] = useState(null);
  const [submitting, setSubmitting] = useState(false);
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
    const file = e.target.files[0];
    if (!file) return setFoto(null);
    const reader = new FileReader();
    reader.onloadend = () => setFoto(reader.result);
    reader.readAsDataURL(file);
  };

  const barang = cariBarang(form.kategori, form.jenisBarang);
  const terdampak = barang ? barang.terdampak : 1;
  const urgensi = hitungUrgensi(terdampak);

  const handleSubmit = async (e) => {
    e.preventDefault();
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
          <label htmlFor="foto">Foto bukti kerusakan (Sebelum Perbaikan)</label>
          <input id="foto" type="file" accept="image/*" onChange={handleFoto} />
          <small className="field-hint">
            Foto ini digunakan sebagai pembanding (Before) saat verifikasi hasil perbaikan.
          </small>
          {foto && <img src={foto} alt="Preview" />}
        </div>

        <div className="report-form-actions">
          <button type="submit" disabled={submitting}>
            {submitting ? "Mengirim Laporan..." : "Kirim Laporan"}
          </button>
        </div>
      </form>
    </div>
  );
}
