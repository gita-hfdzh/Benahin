import { useState } from "react";
import { RUANG_PER_LANTAI, URGENSI } from "../constants";
import { DENAH_W, DENAH_H, getLokasi, getDampak, kodeRuangan, kotakRuangan } from "../utils/lokasi";
import "./DenahLantai.css";

const RADIUS = 11;

export default function DenahLantai({ gedung, lantai, reports, highlightId = null }) {
    const [aktif, setAktif] = useState(null);

    const perRuang = {};
    reports.forEach((r) => {
        if (r.gedung !== gedung) return;
        const lok = getLokasi(r);
        if (!lok || lok.lantai !== lantai) return;
        (perRuang[lok.nomor] ||= []).push(r);
    });

    const titik = [];
    Object.entries(perRuang).forEach(([nomor, daftar]) => {
        const k = kotakRuangan(Number(nomor));
        const jarak = Math.min(30, (k.w - 50) / daftar.length);
        daftar.forEach((r, i) => {
            titik.push({
                report: r,
                ...getDampak(r),
                x: k.x + k.w / 2 + (i - (daftar.length - 1) / 2) * jarak,
                y: k.y + k.h / 2 + 12,
            });
        });
    });

    const t = aktif ? titik.find((p) => p.report.id === aktif) : null;

    const posisi = t && {
        left: `${(t.x / DENAH_W) * 100}%`,
        top: `${(t.y / DENAH_H) * 100}%`,
        transform: `translate(${t.x < DENAH_W * 0.3 ? "-15%" : t.x > DENAH_W * 0.7 ? "-85%" : "-50%"}, ${t.y < 170 ? "18px" : "calc(-100% - 18px)"
            })`,
    };

    const nomorRuang = Array.from({ length: RUANG_PER_LANTAI }, (_, i) => i + 1);

    return (
        <div className="denah-wrap" onClick={() => setAktif(null)}>
            <svg
                className="denah-svg"
                viewBox={`0 0 ${DENAH_W} ${DENAH_H}`}
                role="img"
                aria-label={`Denah ${gedung} lantai ${lantai}`}
            >
                <rect x="4" y="4" width={DENAH_W - 8} height={DENAH_H - 8} rx="10" className="denah-gedung" />

                {/* Koridor */}
                <rect x="20" y="150" width={DENAH_W - 40} height="60" className="denah-koridor" />
                <text x={DENAH_W / 2} y="185" textAnchor="middle" className="denah-teks-koridor">
                    KORIDOR
                </text>

                {/* Ruangan */}
                {nomorRuang.map((n) => {
                    const k = kotakRuangan(n);
                    return (
                        <g key={n}>
                            <rect x={k.x} y={k.y} width={k.w} height={k.h} className="denah-ruang" />
                            <text x={k.x + 12} y={k.y + 22} className="denah-teks-ruang">
                                {kodeRuangan(gedung, lantai, n)}
                            </text>
                        </g>
                    );
                })}

                {/* Titik kerusakan */}
                {titik.map((p) => {
                    const warna = URGENSI[p.urgensi].warna;
                    const redup = highlightId !== null && p.report.id !== highlightId;
                    const sorot = highlightId !== null && p.report.id === highlightId;
                    return (
                        <g
                            key={p.report.id}
                            className="denah-titik"
                            opacity={redup ? 0.35 : 1}
                            tabIndex={0}
                            role="button"
                            aria-label={`${p.report.deskripsi}, ${p.report.ruangan}, urgensi ${p.urgensi}`}
                            onMouseEnter={() => setAktif(p.report.id)}
                            onMouseLeave={() => setAktif(null)}
                            onFocus={() => setAktif(p.report.id)}
                            onBlur={() => setAktif(null)}
                            onClick={(e) => {
                                e.stopPropagation();
                                setAktif(p.report.id);
                            }}
                        >
                            {sorot && <circle cx={p.x} cy={p.y} r={RADIUS} fill={warna} className="denah-pulse" />}
                            <circle cx={p.x} cy={p.y} r={RADIUS} fill={warna} className="denah-lingkaran" />
                        </g>
                    );
                })}
            </svg>

            {t && (
                <div className="denah-tooltip" style={{ ...posisi, borderLeftColor: URGENSI[t.urgensi].warna }}>
                    <strong className="denah-tooltip-judul">{t.report.deskripsi}</strong>
                    <span>Ruangan: {t.report.ruangan}, Lantai {getLokasi(t.report).lantai}</span>
                    <span>Gedung: {t.report.gedung}</span>
                    <span>Jenis: {t.report.jenisBarang || t.report.kategori}</span>
                    <span>Perkiraan terdampak: {t.terdampak} orang</span>
                    <span>Status: {t.report.status}</span>
                    <span
                        className="denah-tooltip-urgensi"
                        style={{ color: URGENSI[t.urgensi].warna, background: URGENSI[t.urgensi].latar }}
                    >
                        Urgensi {t.urgensi}
                    </span>
                </div>
            )}
        </div>
    );
}