/** Evidence log types and local text exports. Pure module (tested). */

export type LogEntry = {
  id: string;
  kind: "note" | "file";
  /** yyyy-mm-dd, chosen by the visitor (when it happened). */
  date: string;
  platform: string;
  label: string;
  note: string;
  /** For file entries. */
  fileName?: string;
  size?: number;
  hash?: string;
};

const esc = (v: string | number | undefined) => {
  const s = v == null ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const byDate = (a: LogEntry, b: LogEntry) => (a.date === b.date ? a.id.localeCompare(b.id) : a.date.localeCompare(b.date));

/** CSV with a UTF-8 BOM so spreadsheet apps show Bangla correctly. */
export function toCsv(entries: LogEntry[], headers: string[]): string {
  const rows = [...entries].sort(byDate).map((e) => [e.date, e.platform, e.label, e.note, e.fileName ?? "", e.size ?? "", e.hash ?? ""].map(esc).join(","));
  return "\uFEFF" + [headers.map(esc).join(","), ...rows].join("\r\n");
}

export function toText(entries: LogEntry[], title: string, exportedAt: string, notes: string[]): string {
  const L = [title, exportedAt, ""];
  [...entries].sort(byDate).forEach((e, i) => {
    L.push(`${i + 1}. ${e.date}${e.platform ? ` · ${e.platform}` : ""}${e.label ? ` · ${e.label}` : ""}`);
    if (e.note) L.push(`   ${e.note}`);
    if (e.fileName) L.push(`   ${e.fileName} (${e.size ?? 0} B)`);
    if (e.hash) L.push(`   SHA-256: ${e.hash}`);
  });
  L.push("", ...notes);
  return L.join("\n");
}
