"use client";

import { useEffect, useState } from "react";

/** /ops: what the watchdog sees (.run/status.json), refreshed every 5 s. Status fields only, never user content. */
type Comp = { state: string; since: string | null; lastRestart: string | null; restarts10m: number };
type Status = {
  updated: string;
  watchdogStarted: string;
  mode: "online" | "offline";
  pin: string;
  internet: string;
  tunnelWanted: boolean;
  tunnelUrl: string | null;
  libraryOrigin: string | null;
  llmMode: string | null;
  lastSwitch: { to: string; at: string; apiDowntimeSec: number; totalSec: number } | null;
  components: Record<string, Comp>;
};

const NAMES: Record<string, string> = { ml: "Classifier", api: "API", web: "Frontend", ngrok: "Tunnel (ngrok)" };

function ago(iso: string | null, now: number): string {
  if (!iso) return "-";
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 90) return `${s} s`;
  if (s < 5400) return `${Math.round(s / 60)} min`;
  return `${(s / 3600).toFixed(1)} h`;
}

export function OpsStatus() {
  const [data, setData] = useState<{ status: Status | null; qr: string | null } | null>(null);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(0);

  useEffect(() => {
    let live = true;
    const load = async () => {
      try {
        const r = await fetch("/ops/status", { cache: "no-store" });
        if (!r.ok) throw new Error(String(r.status));
        const j = await r.json();
        if (live) {
          setData(j);
          setFailed(false);
          setNow(Date.now());
        }
      } catch {
        if (live) setFailed(true);
      }
    };
    load();
    const id = setInterval(load, 5000);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, []);

  const s = data?.status;
  const stale = s ? now - Date.parse(s.updated) > 15000 : false;

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-heading">Pashe Thakbo: status</h1>
      <p className="mt-1 text-muted">This laptop only. Refreshes every 5 seconds.</p>

      {failed && <p className="mt-6 rounded-xl bg-red-50 p-4 text-red-800">Can&apos;t read the status (is the frontend restarting?).</p>}
      {!s && !failed && data && (
        <p className="mt-6 rounded-xl bg-amber-50 p-4 text-amber-900">The watchdog is not running. Use the &quot;Pashe Thakbo – Start&quot; shortcut.</p>
      )}
      {s && (
        <>
          {stale && <p className="mt-6 rounded-xl bg-amber-50 p-4 text-amber-900">No update for {ago(s.updated, now)}: the watchdog may have stopped.</p>}
          <section className="mt-6 rounded-2xl border border-black/10 p-5">
            <p className="text-sm uppercase tracking-wide text-muted">Mode</p>
            <p className={`text-4xl font-bold ${s.mode === "online" ? "text-teal" : "text-amber-700"}`}>{s.mode}</p>
            <p className="mt-1 text-muted">
              pin: {s.pin} · internet: {s.internet} · library: {s.libraryOrigin ?? "-"} · replies: {s.llmMode ?? "-"}
            </p>
            {s.mode === "offline" && <p className="mt-2 font-semibold">Use http://localhost:3000 on this laptop.</p>}
          </section>

          {s.tunnelUrl && (
            <section className="mt-6 rounded-2xl border border-black/10 p-5 text-center">
              <p className="break-all text-3xl font-bold text-heading sm:text-4xl">{s.tunnelUrl}</p>
              {data?.qr && (
                // eslint-disable-next-line @next/next/no-img-element -- a local data: URI, nothing to optimise
                <img src={data.qr} alt={`QR code for ${s.tunnelUrl}`} className="mx-auto mt-4 size-64 bg-white" />
              )}
            </section>
          )}

          <table className="mt-6 w-full text-left">
            <thead className="text-sm text-muted">
              <tr>
                <th className="py-2">Component</th>
                <th>State</th>
                <th>Up for</th>
                <th>Last restart</th>
                <th>Restarts (10 min)</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(s.components).map(([k, c]) => (
                <tr key={k} className="border-t border-black/10">
                  <td className="py-2 font-semibold">{NAMES[k] ?? k}</td>
                  <td className={c.state === "up" ? "text-teal" : c.state === "off" ? "text-muted" : "font-semibold text-red-700"}>{c.state}</td>
                  <td>{c.state === "up" ? ago(c.since, now) : "-"}</td>
                  <td>{c.lastRestart ? `${ago(c.lastRestart, now)} ago` : "-"}</td>
                  <td>{c.restarts10m}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <p className="mt-6 text-sm text-muted">
            Watchdog up for {ago(s.watchdogStarted, now)}
            {s.lastSwitch &&
              ` · last switch: ${s.lastSwitch.to} ${ago(s.lastSwitch.at, now)} ago (API down ${s.lastSwitch.apiDowntimeSec} s, total ${s.lastSwitch.totalSec} s)`}
          </p>
        </>
      )}
    </main>
  );
}
