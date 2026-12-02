import { useCallback, useEffect, useRef, useState } from "react";
import { ReportsContext } from "./ReportsContext";
import { useAuth } from "./AuthContext";

function matchesNotificationUser(notif, user) {
  if (!user || !notif) return false;
  if (notif.targetRole && notif.targetRole !== user.role) return false;
  if (user.role === "admin") return true;

  const targetUname = String(notif.targetUsername || "").toLowerCase();
  const targetName = String(notif.targetName || "").toLowerCase();
  if (!targetUname && !targetName) return true;

  const uname = String(user.username || "").toLowerCase();
  const uFullName = String(user.name || "").toLowerCase();
  return (
    (uname && targetUname === uname) || (uFullName && targetName === uFullName)
  );
}

async function apiJson(url, options = {}) {
  const res = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Permintaan gagal (${res.status})`);
  }
  return data;
}

export function ReportsProvider({ children }) {
  const { user } = useAuth() || {};
  const userRef = useRef(user);

  const [reports, setReports] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sseConnected, setSseConnected] = useState(false);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (notif) => {
      setToasts((prev) => {
        if (prev.some((t) => t.id === notif.id)) return prev;
        return [notif, ...prev].slice(0, 4);
      });
      setTimeout(() => {
        dismissToast(notif.id);
      }, 6500);
    },
    [dismissToast]
  );

  // Muat laporan dan notifikasi dari backend Express
  const refreshAll = useCallback(async () => {
    try {
      const currentUser = userRef.current;
      const reportPromise = apiJson("/api/reports");
      const notifPromise = currentUser
        ? apiJson(
            `/api/notifications?role=${encodeURIComponent(
              currentUser.role
            )}&username=${encodeURIComponent(
              currentUser.username || ""
            )}&name=${encodeURIComponent(currentUser.name || "")}`
          )
        : Promise.resolve([]);

      const [repData, notifData] = await Promise.all([
        reportPromise,
        notifPromise,
      ]);
      setReports(repData);
      setNotifications(notifData);
    } catch {
      // Backend belum aktif; pertahankan state yang ada
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll, user?.role, user?.username, user?.name]);

  // Langganan SSE real-time dari backend
  useEffect(() => {
    const es = new EventSource("/api/events");

    es.addEventListener("connected", () => {
      setSseConnected(true);
    });

    es.onerror = () => {
      setSseConnected(false);
    };

    es.addEventListener("report:created", (e) => {
      const report = JSON.parse(e.data);
      setReports((prev) => {
        if (prev.some((r) => r.id === report.id)) return prev;
        return [report, ...prev];
      });
    });

    es.addEventListener("report:updated", (e) => {
      const updated = JSON.parse(e.data);
      setReports((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r))
      );
    });

    es.addEventListener("report:deleted", (e) => {
      const { id } = JSON.parse(e.data);
      setReports((prev) => prev.filter((r) => r.id !== id));
      setNotifications((prev) => prev.filter((n) => n.reportId !== id));
    });

    es.addEventListener("notification:created", (e) => {
      const notif = JSON.parse(e.data);
      const currentUser = userRef.current;
      if (!matchesNotificationUser(notif, currentUser)) return;

      setNotifications((prev) => {
        if (prev.some((n) => n.id === notif.id)) return prev;
        return [notif, ...prev];
      });
      pushToast(notif);

      if (
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        try {
          new Notification(`Benahin — ${notif.judul}`, {
            body: notif.pesan,
          });
        } catch {
          // Abaikan bila browser memblokir popup sistem
        }
      }
    });

    es.addEventListener("notification:read", (e) => {
      const { id } = JSON.parse(e.data);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, dibaca: true } : n))
      );
    });

    es.addEventListener("notification:read-all", (e) => {
      const payload = JSON.parse(e.data);
      const currentUser = userRef.current;
      if (
        currentUser &&
        (!payload.role || payload.role === currentUser.role)
      ) {
        setNotifications((prev) => prev.map((n) => ({ ...n, dibaca: true })));
      }
    });

    return () => {
      es.close();
      setSseConnected(false);
    };
  }, [pushToast]);

  const addReport = async (data) => {
    const created = await apiJson("/api/reports", {
      method: "POST",
      body: JSON.stringify(data),
    });
    setReports((prev) =>
      prev.some((r) => r.id === created.id) ? prev : [created, ...prev]
    );
    return created;
  };

  const updateStatus = async (id, status, extraData = {}) => {
    const updated = await apiJson(`/api/reports/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({
        status,
        ...extraData,
        aktor: userRef.current?.name || "Admin Sarpras",
        aktorRole: userRef.current?.role || "admin",
      }),
    });
    setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    return updated;
  };

  const verifyRepair = async (id, { hasil, catatan = "" }) => {
    const updated = await apiJson(`/api/reports/${id}/verify`, {
      method: "POST",
      body: JSON.stringify({
        hasil,
        catatan,
        oleh: userRef.current?.name || "Pelapor",
        olehUsername: userRef.current?.username || "",
      }),
    });
    setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    return updated;
  };

  const deleteReport = async (id) => {
    await apiJson(`/api/reports/${id}`, { method: "DELETE" });
    setReports((prev) => prev.filter((r) => r.id !== id));
    setNotifications((prev) => prev.filter((n) => n.reportId !== id));
  };

  const followReport = async (id) => {
    const result = await apiJson(`/api/reports/${id}/follow`, {
      method: "POST",
      body: JSON.stringify({
        username: userRef.current?.username || "",
        name: userRef.current?.name || "",
      }),
    });
    if (result?.report) {
      setReports((prev) =>
        prev.map((r) => (r.id === result.report.id ? result.report : r))
      );
    }
    return result;
  };

  const markNotificationRead = async (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, dibaca: true } : n))
    );
    await apiJson(`/api/notifications/${id}/read`, { method: "PATCH" }).catch(
      () => {}
    );
  };

  const markAllNotificationsRead = async () => {
    const currentUser = userRef.current;
    setNotifications((prev) => prev.map((n) => ({ ...n, dibaca: true })));
    if (!currentUser) return;
    await apiJson("/api/notifications/read-all", {
      method: "PATCH",
      body: JSON.stringify({
        role: currentUser.role,
        username: currentUser.username,
        name: currentUser.name,
      }),
    }).catch(() => {});
  };

  const unreadCount = notifications.filter((n) => !n.dibaca).length;

  return (
    <ReportsContext.Provider
      value={{
        reports,
        notifications,
        unreadCount,
        toasts,
        dismissToast,
        loading,
        sseConnected,
        refreshAll,
        addReport,
        updateStatus,
        verifyRepair,
        followReport,
        deleteReport,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </ReportsContext.Provider>
  );
}
