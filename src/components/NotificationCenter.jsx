import { useEffect, useRef, useState } from "react";
import { useReports } from "../context/ReportsContext";
import { formatRelatif } from "../utils/formatWaktu";
import "./NotificationCenter.css";

function BellIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

function getNotifBadgeClass(type) {
  if (type === "status_selesai" || type === "verify_confirmed") {
    return "notif-dot-green";
  }
  if (type === "status_diproses") {
    return "notif-dot-amber";
  }
  if (type === "verify_rejected") {
    return "notif-dot-red";
  }
  return "notif-dot-blue";
}

export default function NotificationCenter({ onOpenReport }) {
  const {
    notifications,
    unreadCount,
    sseConnected,
    toasts,
    dismissToast,
    markNotificationRead,
    markAllNotificationsRead,
  } = useReports();

  const [open, setOpen] = useState(false);
  const [browserPerm, setBrowserPerm] = useState(() =>
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "unsupported"
  );
  const wrapRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleRequestPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    setBrowserPerm(perm);
  };

  const handleSelectNotif = (notif) => {
    if (!notif.dibaca) {
      markNotificationRead(notif.id);
    }
    setOpen(false);
    if (onOpenReport && notif.reportId) {
      onOpenReport(notif.reportId);
    }
  };

  return (
    <>
      <div className="notif-center" ref={wrapRef}>
        <span
          className={`live-indicator ${sseConnected ? "online" : "offline"}`}
          title={
            sseConnected
              ? "Terhubung ke notifikasi real-time"
              : "Menyambungkan ulang notifikasi real-time..."
          }
        >
          <span className="live-dot" />
          {sseConnected ? "Live" : "Offline"}
        </span>

        <button
          type="button"
          className="notif-bell-btn"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Buka notifikasi"
          title="Notifikasi Real-Time"
        >
          <BellIcon />
          {unreadCount > 0 && (
            <span className="notif-badge">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>

        {open && (
          <div className="notif-dropdown">
            <div className="notif-dropdown-header">
              <div>
                <strong>Notifikasi</strong>
                <span>{unreadCount} belum dibaca</span>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  className="notif-mark-all"
                  onClick={markAllNotificationsRead}
                >
                  Tandai semua dibaca
                </button>
              )}
            </div>

            {browserPerm === "default" && (
              <div className="notif-perm-banner">
                <span>Aktifkan notifikasi desktop agar tahu saat status berubah.</span>
                <button type="button" onClick={handleRequestPermission}>
                  Aktifkan
                </button>
              </div>
            )}

            <div className="notif-list">
              {notifications.length === 0 ? (
                <p className="notif-empty">Belum ada notifikasi.</p>
              ) : (
                notifications.slice(0, 15).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    className={`notif-item ${n.dibaca ? "read" : "unread"}`}
                    onClick={() => handleSelectNotif(n)}
                  >
                    <span className={`notif-type-dot ${getNotifBadgeClass(n.type)}`} />
                    <div className="notif-item-body">
                      <div className="notif-item-top">
                        <strong>{n.judul}</strong>
                        <small>{formatRelatif(n.waktu)}</small>
                      </div>
                      <p>{n.pesan}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Toast popup real-time */}
      {toasts.length > 0 && (
        <div className="notif-toast-stack" aria-live="polite">
          {toasts.map((toast) => (
            <div key={toast.id} className="notif-toast">
              <span
                className={`notif-type-dot ${getNotifBadgeClass(toast.type)}`}
              />
              <div
                className="notif-toast-content"
                onClick={() => {
                  dismissToast(toast.id);
                  handleSelectNotif(toast);
                }}
              >
                <strong>{toast.judul}</strong>
                <p>{toast.pesan}</p>
              </div>
              <button
                type="button"
                className="notif-toast-close"
                onClick={() => dismissToast(toast.id)}
                aria-label="Tutup notifikasi"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
