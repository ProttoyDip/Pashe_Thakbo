/**
 * Report tracker helpers. Pure module — tickets live only in React state (memory) on the
 * visitor's device; nothing here stores, sends or logs anything.
 */

export const stages = ["found", "reported", "removed"] as const;
export type Stage = (typeof stages)[number];

export type Ticket = {
  id: number;
  place: string; // platform / place label as shown to the visitor
  link: string; // optional, pasted by the visitor — memory only
  note: string;
  stage: Stage;
  createdAt: number;
  reportedAt: number | null;
  removedAt: number | null;
};

export const DAY = 24 * 60 * 60 * 1000;
export const NO_REPLY_DAYS = 7;

export function moveTicket(t: Ticket, to: Stage, now: number): Ticket {
  if (t.stage === to) return t;
  return {
    ...t,
    stage: to,
    reportedAt: to === "found" ? null : (t.reportedAt ?? now),
    removedAt: to === "removed" ? now : null,
  };
}

export function nextStage(s: Stage): Stage | null {
  const i = stages.indexOf(s);
  return i < stages.length - 1 ? stages[i + 1] : null;
}
export function prevStage(s: Stage): Stage | null {
  const i = stages.indexOf(s);
  return i > 0 ? stages[i - 1] : null;
}

/** Reported, still up, and no change for 7 days or more. */
export function isNoReply(t: Ticket, now: number): boolean {
  return t.stage === "reported" && t.reportedAt !== null && now - t.reportedAt >= NO_REPLY_DAYS * DAY;
}

const iso = (ms: number | null) => (ms === null ? "" : new Date(ms).toISOString().slice(0, 10));
const csvCell = (v: string) => {
  // neutralise spreadsheet formulas and quote everything
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
};

export type ExportLabels = { place: string; link: string; note: string; stage: string; reported: string; removed: string; stageNames: Record<Stage, string> };

export function toCsv(tickets: Ticket[], l: ExportLabels): string {
  const head = [l.place, l.link, l.note, l.stage, l.reported, l.removed].map(csvCell).join(",");
  const rows = tickets.map((t) => [t.place, t.link, t.note, l.stageNames[t.stage], iso(t.reportedAt), iso(t.removedAt)].map(csvCell).join(","));
  // BOM so Bangla opens correctly in spreadsheet apps
  return "﻿" + [head, ...rows].join("\r\n");
}

export function toText(tickets: Ticket[], l: ExportLabels, title: string): string {
  const lines = [title, ""];
  tickets.forEach((t, i) => {
    lines.push(`${i + 1}. ${t.place} — ${l.stageNames[t.stage]}`);
    if (t.link) lines.push(`   ${l.link}: ${t.link}`);
    if (t.note) lines.push(`   ${l.note}: ${t.note}`);
    if (t.reportedAt) lines.push(`   ${l.reported}: ${iso(t.reportedAt)}`);
    if (t.removedAt) lines.push(`   ${l.removed}: ${iso(t.removedAt)}`);
  });
  return lines.join("\n");
}

/** Neutral file names — nothing that reveals what the file is about. */
export const exportNames = { csv: "notes.csv", txt: "notes.txt", plan: "list.txt" } as const;
