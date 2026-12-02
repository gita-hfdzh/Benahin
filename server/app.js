import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mutateDb, readDb, makeId } from "./store.js";
import { cariLaporanDuplikat, isLaporanAktif } from "../shared/duplikat.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, "..", "dist");

export function createApp() {
  const app = express();
  const sseClients = new Set();

  app.use(express.json({ limit: "15mb" }));

  // Broadcast event ke semua klien SSE yang terhubung
  function broadcast(eventName, payload) {
    const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const res of sseClients) {
      try {
        res.write(frame);
      } catch {
        sseClients.delete(res);
      }
    }
  }

  // Buat notifikasi untuk pelapor utama dan semua pengikut laporan
  function buildFollowerNotifications(report, base) {
    const recipients = [
      {
        username: report.pelaporUsername || "",
        name: report.namaPelapor || "",
      },
      ...(Array.isArray(report.pengikut) ? report.pengikut : []),
    ];

    const seen = new Set();
    const result = [];
    for (const r of recipients) {
      const uname = String(r.username || "").trim().toLowerCase();
      const name = String(r.name || "").trim().toLowerCase();
      const key = uname ? `u:${uname}` : name ? `n:${name}` : "";
      if (!key || seen.has(key)) continue;
      seen.add(key);

      result.push({
        id: makeId("notif"),
        reportId: report.id,
        targetRole: "pelapor",
        targetUsername: r.username || "",
        targetName: r.name || "",
        dibaca: false,
        ...base,
      });
    }
    return result;
  }

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, clients: sseClients.size });
  });

  // Stream Server-Sent Events untuk notifikasi & update laporan real-time
  app.get("/api/events", (req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    res.write(
      `event: connected\ndata: ${JSON.stringify({ ok: true, time: new Date().toISOString() })}\n\n`
    );

    sseClients.add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(": ping\n\n");
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 25000);

    req.on("close", () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  // Ambil seluruh laporan
  app.get("/api/reports", (_req, res) => {
    const { reports } = readDb();
    res.json(reports);
  });

  // Buat laporan baru (dengan pencegahan laporan duplikat & bukti wajib)
  app.post("/api/reports", async (req, res) => {
    const data = req.body || {};
    if (
      !String(data.namaPelapor || "").trim() ||
      !data.gedung ||
      !data.ruangan ||
      !String(data.deskripsi || "").trim()
    ) {
      return res.status(400).json({
        error: "Nama pelapor, gedung, ruangan, dan deskripsi wajib diisi.",
      });
    }

    if (!String(data.foto || "").trim()) {
      return res.status(400).json({
        error: "Foto bukti kerusakan wajib dilampirkan saat melapor.",
      });
    }

    const outcome = await mutateDb((db) => {
      const { exactMatch } = cariLaporanDuplikat(db.reports, data);
      if (exactMatch) {
        return { duplicate: exactMatch };
      }

      const now = new Date().toISOString();
      const maxId = db.reports.reduce(
        (max, r) => Math.max(max, Number(r.id) || 0),
        0
      );
      const nextId = Math.max(Date.now(), maxId + 1);

      const newReport = {
        ...data,
        id: nextId,
        fakultas: data.fakultas || "Fakultas MIPA",
        pengikut: [],
        status: "Menunggu",
        tanggal: now.slice(0, 10),
        timeline: [
          {
            id: makeId("tl"),
            status: "Menunggu",
            judul: "Laporan Diterima",
            deskripsi: `Laporan kerusakan di ${data.gedung} (${data.ruangan}) telah diterima dan menunggu penugasan teknisi.`,
            aktor: data.namaPelapor,
            waktu: now,
          },
        ],
        verifikasiPelapor: {
          status: "belum",
          catatan: "",
          waktu: null,
          oleh: "",
        },
      };

      const notifAdmin = {
        id: makeId("notif"),
        reportId: newReport.id,
        targetRole: "admin",
        targetUsername: "admin",
        targetName: "Admin Sarpras",
        type: "report_created",
        judul: "Laporan kerusakan baru",
        pesan: `${newReport.namaPelapor} melaporkan ${newReport.jenisBarang || newReport.kategori} di ${newReport.gedung} (${newReport.ruangan}).`,
        waktu: now,
        dibaca: false,
      };

      const notifPelapor = {
        id: makeId("notif"),
        reportId: newReport.id,
        targetRole: "pelapor",
        targetUsername: newReport.pelaporUsername || "",
        targetName: newReport.namaPelapor,
        type: "status_menunggu",
        judul: "Laporan diterima",
        pesan: `Laporan Anda untuk ${newReport.gedung} (${newReport.ruangan}) telah diterima dan menunggu verifikasi teknisi.`,
        waktu: now,
        dibaca: false,
      };

      db.reports.unshift(newReport);
      db.notifications.unshift(notifAdmin, notifPelapor);

      return { newReport, notifAdmin, notifPelapor };
    });

    if (outcome.duplicate) {
      return res.status(409).json({
        error: `Laporan serupa di ${outcome.duplicate.gedung} (${outcome.duplicate.ruangan}) untuk ${outcome.duplicate.jenisBarang || outcome.duplicate.kategori} sudah tercatat dan masih aktif (${outcome.duplicate.status}). Silakan klik "Ikut Pantau" agar tidak terjadi duplikasi.`,
        duplicate: outcome.duplicate,
      });
    }

    broadcast("report:created", outcome.newReport);
    broadcast("notification:created", outcome.notifAdmin);
    broadcast("notification:created", outcome.notifPelapor);

    return res.status(201).json(outcome.newReport);
  });

  // Gabung pantau laporan yang sudah ada (mencegah laporan duplikat)
  app.post("/api/reports/:id/follow", async (req, res) => {
    const id = Number(req.params.id);
    const { username = "", name = "" } = req.body || {};

    const cleanName = String(name || username || "").trim();
    const cleanUsername = String(username || "").trim();
    if (!cleanName) {
      return res.status(400).json({ error: "Identitas pelapor wajib diisi." });
    }

    const existing = readDb().reports.find((r) => r.id === id);
    if (!existing) {
      return res.status(404).json({ error: "Laporan tidak ditemukan." });
    }

    if (!isLaporanAktif(existing)) {
      return res.status(400).json({
        error: "Laporan ini sudah selesai dan terverifikasi. Silakan buat laporan baru.",
      });
    }

    const now = new Date().toISOString();
    const result = await mutateDb((db) => {
      const idx = db.reports.findIndex((r) => r.id === id);
      if (idx === -1) return null;
      const cur = db.reports[idx];

      const unameLower = cleanUsername.toLowerCase();
      const nameLower = cleanName.toLowerCase();

      const isPrimary =
        (unameLower &&
          String(cur.pelaporUsername || "").toLowerCase() === unameLower) ||
        String(cur.namaPelapor || "").toLowerCase() === nameLower;

      const followers = Array.isArray(cur.pengikut) ? cur.pengikut : [];
      const alreadyFollower = followers.some(
        (f) =>
          (unameLower && String(f.username || "").toLowerCase() === unameLower) ||
          String(f.name || "").toLowerCase() === nameLower
      );

      if (isPrimary || alreadyFollower) {
        return { report: cur, alreadyFollowing: true };
      }

      const nextFollower = {
        username: cleanUsername,
        name: cleanName,
        waktu: now,
      };

      const timelineEntry = {
        id: makeId("tl"),
        status: cur.status,
        judul: "Pelapor Tambahan Bergabung",
        deskripsi: `${cleanName} melaporkan kendala yang sama dan ikut memantau progres perbaikan.`,
        aktor: cleanName,
        waktu: now,
      };

      const notifAdmin = {
        id: makeId("notif"),
        reportId: cur.id,
        targetRole: "admin",
        targetUsername: "admin",
        targetName: "Admin Sarpras",
        type: "report_created",
        judul: "Laporan serupa dikonfirmasi pelapor lain",
        pesan: `${cleanName} ikut melaporkan kerusakan yang sama di ${cur.gedung} (${cur.ruangan}).`,
        waktu: now,
        dibaca: false,
      };

      const updated = {
        ...cur,
        pengikut: [...followers, nextFollower],
        timeline: [...(cur.timeline || []), timelineEntry],
      };

      db.reports[idx] = updated;
      db.notifications.unshift(notifAdmin);
      return { report: updated, notifAdmin, alreadyFollowing: false };
    });

    if (!result) {
      return res.status(404).json({ error: "Laporan tidak ditemukan." });
    }

    if (!result.alreadyFollowing) {
      broadcast("report:updated", result.report);
      broadcast("notification:created", result.notifAdmin);
    }

    return res.json(result);
  });

  // Perbarui status laporan oleh Admin / Teknisi
  app.patch("/api/reports/:id/status", async (req, res) => {
    const id = Number(req.params.id);
    const {
      status,
      estimasiSelesai,
      buktiSelesai,
      catatanAdmin,
      aktor = "Admin Sarpras",
      aktorRole,
    } = req.body || {};

    if (aktorRole && aktorRole !== "admin") {
      return res.status(403).json({
        error: "Hanya Admin yang dapat mengubah status laporan.",
      });
    }

    const validStatuses = ["Menunggu", "Sedang Diproses", "Selesai"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: "Status tidak valid." });
    }

    const existing = readDb().reports.find((r) => r.id === id);
    if (!existing) {
      return res.status(404).json({ error: "Laporan tidak ditemukan." });
    }

    if (status === "Sedang Diproses" && !String(estimasiSelesai || "").trim()) {
      return res.status(400).json({
        error: "Estimasi waktu pengerjaan wajib diisi saat status Sedang Diproses.",
      });
    }

    const finalBukti =
      status === "Selesai"
        ? buktiSelesai || existing.buktiSelesai || null
        : existing.buktiSelesai || null;

    if (status === "Selesai" && !finalBukti) {
      return res.status(400).json({
        error:
          "Foto bukti sesudah perbaikan wajib diunggah sebelum menyelesaikan laporan.",
      });
    }

    const now = new Date().toISOString();
    let timelineJudul = "Status Diperbarui";
    let timelineDeskripsi = catatanAdmin || `Status berubah menjadi ${status}.`;
    let notifType = "status_menunggu";
    let notifJudul = "Laporan diterima";
    let notifPesan = `Laporan di ${existing.gedung} (${existing.ruangan}) berstatus ${status}.`;

    if (status === "Menunggu") {
      timelineJudul = "Laporan Diterima";
      timelineDeskripsi =
        catatanAdmin || "Laporan diterima kembali dalam antrean penanganan.";
      notifType = "status_menunggu";
      notifJudul = "Laporan diterima";
      notifPesan = `Laporan Anda di ${existing.gedung} (${existing.ruangan}) berada dalam antrean penanganan.`;
    } else if (status === "Sedang Diproses") {
      timelineJudul = "Teknisi Mulai Memperbaiki";
      timelineDeskripsi = `Estimasi selesai: ${estimasiSelesai}.${
        catatanAdmin ? ` Catatan: ${catatanAdmin}` : ""
      }`;
      notifType = "status_diproses";
      notifJudul = "Teknisi mulai memperbaiki";
      notifPesan = `Perbaikan di ${existing.gedung} (${existing.ruangan}) sedang dikerjakan. Estimasi selesai: ${estimasiSelesai}.`;
    } else if (status === "Selesai") {
      timelineJudul = "Perbaikan Selesai";
      timelineDeskripsi = `${
        catatanAdmin || "Fasilitas selesai diperbaiki dan foto bukti sesudah perbaikan telah diunggah."
      } Menunggu konfirmasi pelapor.`;
      notifType = "status_selesai";
      notifJudul = "Perbaikan selesai — perlu verifikasi";
      notifPesan = `Perbaikan di ${existing.gedung} (${existing.ruangan}) selesai! Lihat perbandingan foto before-after dan konfirmasi hasilnya.`;
    }

    const timelineEntry = {
      id: makeId("tl"),
      status,
      judul: timelineJudul,
      deskripsi: timelineDeskripsi,
      aktor,
      waktu: now,
    };

    const notifsPelapor = buildFollowerNotifications(existing, {
      type: notifType,
      judul: notifJudul,
      pesan: notifPesan,
      waktu: now,
    });

    const updatedReport = await mutateDb((db) => {
      const idx = db.reports.findIndex((r) => r.id === id);
      if (idx === -1) return null;

      const cur = db.reports[idx];
      const nextVerifikasi =
        status === "Selesai"
          ? { status: "menunggu", catatan: "", waktu: null, oleh: "" }
          : cur.verifikasiPelapor?.status === "ditolak"
            ? cur.verifikasiPelapor
            : { status: "belum", catatan: "", waktu: null, oleh: "" };

      const next = {
        ...cur,
        status,
        estimasiSelesai:
          status === "Sedang Diproses"
            ? estimasiSelesai
            : status === "Menunggu"
              ? ""
              : cur.estimasiSelesai || "",
        buktiSelesai: finalBukti,
        catatanAdmin:
          catatanAdmin !== undefined ? catatanAdmin : cur.catatanAdmin || "",
        timeline: [...(cur.timeline || []), timelineEntry],
        verifikasiPelapor: nextVerifikasi,
      };

      db.reports[idx] = next;
      db.notifications.unshift(...notifsPelapor);
      return next;
    });

    broadcast("report:updated", updatedReport);
    for (const notif of notifsPelapor) {
      broadcast("notification:created", notif);
    }

    return res.json(updatedReport);
  });

  // Verifikasi Before-After oleh Pelapor
  app.post("/api/reports/:id/verify", async (req, res) => {
    const id = Number(req.params.id);
    const {
      hasil,
      catatan = "",
      oleh = "Pelapor",
      olehUsername = "",
    } = req.body || {};

    if (!["terkonfirmasi", "ditolak"].includes(hasil)) {
      return res.status(400).json({ error: "Hasil verifikasi tidak valid." });
    }

    const existing = readDb().reports.find((r) => r.id === id);
    if (!existing) {
      return res.status(404).json({ error: "Laporan tidak ditemukan." });
    }

    if (olehUsername) {
      const ownerUname = String(existing.pelaporUsername || "").toLowerCase();
      const ownerName = String(existing.namaPelapor || "").toLowerCase();
      const actorUname = String(olehUsername).toLowerCase();
      const actorName = String(oleh || "").toLowerCase();
      const isOwner =
        (ownerUname && ownerUname === actorUname) ||
        (!ownerUname && ownerName && ownerName === actorName);
      if (!isOwner) {
        return res.status(403).json({
          error:
            "Hanya pelapor pemilik laporan yang dapat mengonfirmasi hasil perbaikan.",
        });
      }
    }

    if (existing.status !== "Selesai" || !existing.buktiSelesai) {
      return res.status(400).json({
        error:
          "Verifikasi pelapor hanya dapat dilakukan setelah teknisi menyelesaikan perbaikan dan mengunggah foto sesudah.",
      });
    }

    if (hasil === "ditolak" && !String(catatan).trim()) {
      return res.status(400).json({
        error: "Mohon tuliskan catatan alasan mengapa kerusakan belum teratasi.",
      });
    }

    const now = new Date().toISOString();
    const isConfirmed = hasil === "terkonfirmasi";

    const timelineEntry = {
      id: makeId("tl"),
      status: isConfirmed ? "Terverifikasi" : "Sedang Diproses",
      judul: isConfirmed
        ? "Dikonfirmasi Sudah Teratasi"
        : "Perbaikan Ulang Diminta",
      deskripsi: isConfirmed
        ? catatan.trim() ||
          "Pelapor mengonfirmasi bahwa kerusakan benar-benar telah ditangani."
        : `Pelapor menilai perbaikan belum tuntas: ${catatan.trim()}`,
      aktor: oleh,
      waktu: now,
    };

    const notifAdmin = {
      id: makeId("notif"),
      reportId: existing.id,
      targetRole: "admin",
      targetUsername: "admin",
      targetName: "Admin Sarpras",
      type: isConfirmed ? "verify_confirmed" : "verify_rejected",
      judul: isConfirmed
        ? "Perbaikan dikonfirmasi pelapor"
        : "Pelapor meminta perbaikan ulang",
      pesan: isConfirmed
        ? `${oleh} mengonfirmasi perbaikan di ${existing.gedung} (${existing.ruangan}) telah selesai dengan baik.`
        : `${oleh} melaporkan kerusakan di ${existing.gedung} (${existing.ruangan}) belum teratasi: "${catatan.trim()}"`,
      waktu: now,
      dibaca: false,
    };

    const updatedReport = await mutateDb((db) => {
      const idx = db.reports.findIndex((r) => r.id === id);
      if (idx === -1) return null;

      const cur = db.reports[idx];
      const next = {
        ...cur,
        status: isConfirmed ? "Selesai" : "Sedang Diproses",
        buktiSelesai: isConfirmed ? cur.buktiSelesai : null,
        buktiSelesaiSebelumnya: isConfirmed
          ? cur.buktiSelesaiSebelumnya || null
          : cur.buktiSelesai,
        verifikasiPelapor: {
          status: hasil,
          catatan: catatan.trim(),
          waktu: now,
          oleh,
        },
        timeline: [...(cur.timeline || []), timelineEntry],
      };

      db.reports[idx] = next;
      db.notifications.unshift(notifAdmin);
      return next;
    });

    broadcast("report:updated", updatedReport);
    broadcast("notification:created", notifAdmin);

    return res.json(updatedReport);
  });

  // Hapus laporan
  app.delete("/api/reports/:id", async (req, res) => {
    const id = Number(req.params.id);
    const removed = await mutateDb((db) => {
      const idx = db.reports.findIndex((r) => r.id === id);
      if (idx === -1) return false;
      db.reports.splice(idx, 1);
      db.notifications = db.notifications.filter((n) => n.reportId !== id);
      return true;
    });

    if (!removed) {
      return res.status(404).json({ error: "Laporan tidak ditemukan." });
    }

    broadcast("report:deleted", { id });
    return res.json({ deleted: true, id });
  });

  // Ambil daftar notifikasi
  app.get("/api/notifications", (req, res) => {
    const { role, username, name } = req.query;
    const { notifications } = readDb();

    const filtered = notifications.filter((n) => {
      if (!role) return true;
      if (n.targetRole !== role) return false;
      if (role === "admin") return true;
      const uname = String(username || "").toLowerCase();
      const targetUname = String(n.targetUsername || "").toLowerCase();
      const targetName = String(n.targetName || "").toLowerCase();
      const qName = String(name || "").toLowerCase();
      if (!targetUname && !targetName) return true;
      return (
        (uname && targetUname === uname) ||
        (qName && targetName === qName)
      );
    });

    res.json(filtered);
  });

  // Tandai satu notifikasi telah dibaca
  app.patch("/api/notifications/:id/read", async (req, res) => {
    const { id } = req.params;
    const updated = await mutateDb((db) => {
      const item = db.notifications.find((n) => n.id === id);
      if (!item) return null;
      item.dibaca = true;
      return item;
    });

    if (!updated) {
      return res.status(404).json({ error: "Notifikasi tidak ditemukan." });
    }

    broadcast("notification:read", { id });
    return res.json(updated);
  });

  // Tandai semua notifikasi milik role/user telah dibaca
  app.patch("/api/notifications/read-all", async (req, res) => {
    const { role, username, name } = req.body || {};
    await mutateDb((db) => {
      for (const n of db.notifications) {
        if (role && n.targetRole !== role) continue;
        if (role === "pelapor") {
          const uname = String(username || "").toLowerCase();
          const qName = String(name || "").toLowerCase();
          const targetUname = String(n.targetUsername || "").toLowerCase();
          const targetName = String(n.targetName || "").toLowerCase();
          const matchesUser =
            (!targetUname && !targetName) ||
            (uname && targetUname === uname) ||
            (qName && targetName === qName);
          if (!matchesUser) continue;
        }
        n.dibaca = true;
      }
    });

    broadcast("notification:read-all", { role, username, name });
    return res.json({ ok: true });
  });

  // Sajikan frontend hasil build pada mode produksi / Docker
  if (fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get("/{*path}", (req, res, next) => {
      if (req.path.startsWith("/api")) return next();
      return res.sendFile(path.join(DIST_DIR, "index.html"));
    });
  }

  return app;
}
