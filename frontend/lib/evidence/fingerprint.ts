/**
 * Decorative fingerprint pattern derived deterministically from a SHA-256 hex string.
 * Same hash → same pattern; different hashes → different patterns. The hex text stays the
 * authoritative value — this drawing is only a visual aid. Pure module (tested).
 */

export type Arc = { d: string; width: number; tone: number };

const bytes = (hex: string) => {
  const out: number[] = [];
  for (let i = 0; i + 1 < hex.length && out.length < 32; i += 2) out.push(parseInt(hex.slice(i, i + 2), 16) || 0);
  while (out.length < 32) out.push(0);
  return out;
};

const pt = (cx: number, cy: number, rx: number, ry: number, a: number) => [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as const;
const f = (n: number) => Math.round(n * 100) / 100;

/** Irregular concentric arcs in a 120×120 box. */
export function fingerprintArcs(hex: string): Arc[] {
  const b = bytes(hex.toLowerCase());
  const arcs: Arc[] = [];
  const cx = 60 + (b[0] % 7) - 3;
  const cy = 62 + (b[1] % 7) - 3;
  for (let i = 0; i < 10; i++) {
    const k = b[(i * 3 + 2) % 32];
    const k2 = b[(i * 3 + 3) % 32];
    const k3 = b[(i * 3 + 4) % 32];
    const ry = 7 + i * 4.9 + (k % 3) * 0.6;
    const rx = ry * (0.82 + (k2 % 9) / 50);
    const start = ((k3 / 255) * 2 - 1) * Math.PI;
    // one or two segments per ring, leaving an irregular gap like a real print
    const segs = k % 2 === 0 ? 1 : 2;
    const total = Math.PI * (1.15 + (k2 % 70) / 100);
    for (let s = 0; s < segs; s++) {
      const len = segs === 1 ? total : total / 2 - 0.12;
      const a0 = start + s * (total / 2 + 0.12);
      const a1 = a0 + len;
      const [x0, y0] = pt(cx, cy, rx, ry, a0);
      const [x1, y1] = pt(cx, cy, rx, ry, a1);
      const large = len > Math.PI ? 1 : 0;
      arcs.push({ d: `M${f(x0)} ${f(y0)}A${f(rx)} ${f(ry)} 0 ${large} 1 ${f(x1)} ${f(y1)}`, width: 1.6 + (k3 % 3) * 0.35, tone: i % 3 });
    }
  }
  return arcs;
}
