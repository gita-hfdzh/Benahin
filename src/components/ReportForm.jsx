import { useState } from "react";
import { KATEGORI, GEDUNG, LANTAI, RUANG_PER_LANTAI, BARANG, URGENSI } from "../constants";
import { useAuth } from "../context/AuthContext";
import { hitungUrgensi, cariBarang, kodeRuangan } from "../utils/lokasi";
import "./ReportForm.css";

const AWAL = {
  namaPelapor: "",
  gedung: GEDUNG[0],
  lantai: LANTAI[0],
  nomorRuang: 1,
  kategori: KATEGORI[0],
  jenisBarang: BARANG[KATEGORI[0]][0].nama,
  deskripsi: "",
};

export default function ReportForm({ onSubmit }) {
  const { user } = useAuth() || {};
  const [form, setForm] = useState(() => ({
    ...AWAL,
    namaPelapor: user?.name || "",
  }));
  const [foto, setFoto] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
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
  const kode = kodeRuangan(form.gedung, form.lantai, form.nomorRuang);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      lantai: Number(form.lantai),
      nomorRuang: Number(form.nomorRuang),
      ruangan: kode,
      terdampak,
      urgensi,
      foto,
    });
    setForm({
      ...AWAL,
      namaPelapor: user?.name || "",
    });
    setFoto(null);
  };

  return (
    <form className="report-form" onSubmit={handleSubmit}>
      <h2>Lapor Kerusakan</h2>

      <div className="field">
        <label htmlFor="namaPelapor">Nama pelapor</label>
        <input id="namaPelapor" name="namaPelapor" value={form.namaPelapor} onChange={handleChange} required />
      </div>

      <div className="field">
        <label htmlFor="gedung">Gedung</label>
        <select id="gedung" name="gedung" value={form.gedung} onChange={handleChange}>
          {GEDUNG.map((g) => <option key={g}>{g}</option>)}
        </select>
      </div>

      <div className="field">
        <label htmlFor="lantai">Lantai</label>
        <select id="lantai" name="lantai" value={form.lantai} onChange={handleChange}>
          {LANTAI.map((l) => <option key={l} value={l}>Lantai {l}</option>)}
        </select>
      </div>

      <div className="field">
        <label htmlFor="nomorRuang">Nomor ruangan</label>
        <select id="nomorRuang" name="nomorRuang" value={form.nomorRuang} onChange={handleChange}>
          {Array.from({ length: RUANG_PER_LANTAI }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {kodeRuangan(form.gedung, form.lantai, n)}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="kategori">Kategori barang</label>
        <select id="kategori" name="kategori" value={form.kategori} onChange={handleChange}>
          {KATEGORI.map((k) => <option key={k}>{k}</option>)}
        </select>
      </div>

      <div className="field">
        <label htmlFor="jenisBarang">Jenis barang</label>
        <select id="jenisBarang" name="jenisBarang" value={form.jenisBarang} onChange={handleChange}>
          {BARANG[form.kategori].map((b) => <option key={b.nama}>{b.nama}</option>)}
        </select>
        <small className="urgensi-info">
          Perkiraan terdampak: {terdampak} orang. Urgensi otomatis:{" "}
          <strong style={{ color: URGENSI[urgensi].warna }}>{urgensi}</strong>
        </small>
      </div>

      <div className="field">
        <label htmlFor="deskripsi">Deskripsi kerusakan</label>
        <textarea id="deskripsi" name="deskripsi" value={form.deskripsi} onChange={handleChange} required />
      </div>

      <div className="field">
        <label htmlFor="foto">Foto bukti</label>
        <input id="foto" type="file" accept="image/*" onChange={handleFoto} />
        {foto && <img src={foto} alt="Preview" />}
      </div>

      <button type="submit">Kirim Laporan</button>
    </form>
  );
}