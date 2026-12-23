import { useEffect, useState, useCallback } from "react";
import { API_BASE_URL, getTables } from "../services/api";

/* Status meja real-time (FS-1).
   Utama: Server-Sent Events dari GET /tables/stream, sehingga status berubah
   begitu staf memperbarui tanpa muat ulang. Bila SSE gagal (mis. di hosting
   serverless), otomatis turun ke polling tiap 10 detik. */
export default function useLiveTables() {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);

  const apply = useCallback((rows) => {
    setTables(rows);
    setError("");
    setLoading(false);
    setUpdatedAt(new Date());
  }, []);

  const refresh = useCallback(async () => {
    try {
      apply(await getTables());
    } catch (e) {
      setError(e.message);
      setLoading(false);
    }
  }, [apply]);

  useEffect(() => {
    let es = null;
    let timer = null;
    let closed = false;

    const startPolling = () => {
      if (timer || closed) return;
      refresh();
      timer = setInterval(refresh, 10000);
    };

    if (typeof EventSource === "undefined") {
      startPolling();
    } else {
      es = new EventSource(`${API_BASE_URL}/tables/stream`);
      es.addEventListener("tables", (ev) => {
        try { apply(JSON.parse(ev.data)); } catch { /* abaikan paket rusak */ }
      });
      es.onerror = () => {
        // EventSource mencoba tersambung ulang sendiri; sambil menunggu, pakai polling
        startPolling();
      };
      es.onopen = () => {
        if (timer) { clearInterval(timer); timer = null; }
      };
    }

    return () => {
      closed = true;
      if (es) es.close();
      if (timer) clearInterval(timer);
    };
  }, [apply, refresh]);

  return { tables, loading, error, updatedAt, refresh };
}
