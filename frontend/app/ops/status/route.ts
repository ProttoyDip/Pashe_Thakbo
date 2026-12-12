import { readFile } from "node:fs/promises";
import path from "node:path";
import { connection } from "next/server";

/**
 * The watchdog's status for /ops (localhost only: proxy.ts). Reads ../.run/status.json and qr.svg, both written by
 * scripts/watchdog.ps1: component states, mode, tunnel URL, times. No user content exists in either file.
 */
const RUN = path.join(process.cwd(), "..", ".run");

async function read(name: string): Promise<string | null> {
  try {
    return (await readFile(path.join(RUN, name), "utf8")).replace(/^﻿/, ""); // PowerShell 5 writes a BOM
  } catch {
    return null;
  }
}

export async function GET(): Promise<Response> {
  await connection(); // read on every request, never prerendered at build time
  const [raw, svg] = await Promise.all([read("status.json"), read("qr.svg")]);
  let status: unknown = null;
  try {
    status = raw ? JSON.parse(raw) : null;
  } catch {
    status = null; // mid-write: the next poll gets it
  }
  const qr = svg ? `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}` : null;
  return Response.json({ status, qr }, { headers: { "Cache-Control": "no-store" } });
}
