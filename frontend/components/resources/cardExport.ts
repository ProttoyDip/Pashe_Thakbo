import type { CardData } from "./PocketCard";

/**
 * Draws the pocket card on a canvas entirely in the browser and returns a PNG data URL.
 * Nothing is uploaded. The PNG carries no metadata beyond pixels (canvas exports none).
 */
const W = 1011; // 85.6 mm at 300 dpi
const H = 638; // 54 mm at 300 dpi

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function front(ctx: CanvasRenderingContext2D, d: CardData, font: string) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#176F65");
  g.addColorStop(1, "#164B49");
  roundRect(ctx, 0, 0, W, H, 54);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.beginPath();
  ctx.ellipse(W - 60, 40, 200, 140, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.textBaseline = "top";
  let y = 56;
  if (d.brand) {
    ctx.fillStyle = "#F7E5AE";
    ctx.font = `700 40px ${font}`;
    ctx.fillText(d.brand, 60, y);
    y += 58;
  }
  ctx.fillStyle = "#fff";
  ctx.font = `700 58px ${font}`;
  ctx.fillText(d.phrase, 60, y);

  const colW = (W - 120) / 2;
  d.lines.forEach((l, i) => {
    const x = 60 + (i % 2) * colW;
    const ly = H - 250 + Math.floor(i / 2) * 110;
    ctx.fillStyle = "#DCECE5";
    ctx.font = `500 30px ${font}`;
    ctx.fillText(l.label, x, ly, colW - 20);
    ctx.fillStyle = "#fff";
    ctx.font = `700 60px ${font}`;
    ctx.fillText(l.phone, x, ly + 36, colW - 20);
  });
}

function back(ctx: CanvasRenderingContext2D, d: CardData, font: string) {
  roundRect(ctx, 0, 0, W, H, 54);
  ctx.fillStyle = "#F8F7EF";
  ctx.fill();
  ctx.strokeStyle = "#DCE6DF";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.textBaseline = "top";
  ctx.fillStyle = "#F28E76";
  ctx.font = `700 38px ${font}`;
  ctx.fillText(d.actionsTitle, 60, 56);
  ctx.fillStyle = "#164B49";
  ctx.font = `600 42px ${font}`;
  d.actions.forEach((a, i) => ctx.fillText(`${i + 1}. ${a}`, 60, 120 + i * 62, W - 120));
  if (d.legalPhone) {
    ctx.font = `500 32px ${font}`;
    ctx.fillText(d.legal, 60, H - 150);
    ctx.fillStyle = "#176F65";
    ctx.font = `700 56px ${font}`;
    ctx.fillText(d.legalPhone, 60, H - 108);
  }
  if (d.reassure) {
    ctx.fillStyle = "#64736E";
    ctx.font = `italic 500 30px ${font}`;
    ctx.textAlign = "right";
    ctx.fillText(d.reassure, W - 60, H - 90, W / 2);
    ctx.textAlign = "left";
  }
}

export async function renderCardPng(d: CardData, kind: "wallet" | "wallpaper", font: string): Promise<string> {
  await document.fonts?.ready;
  const canvas = document.createElement("canvas");
  const gap = 60;
  if (kind === "wallet") {
    canvas.width = W;
    canvas.height = H * 2 + gap;
  } else {
    canvas.width = 1080;
    canvas.height = 1920;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas unavailable");

  if (kind === "wallpaper") {
    const bg = ctx.createLinearGradient(0, 0, 0, 1920);
    bg.addColorStop(0, "#F2F5EF");
    bg.addColorStop(1, "#FCEDE5");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1920);
    const s = 960 / W;
    ctx.save();
    ctx.translate(60, 300);
    ctx.scale(s, s);
    front(ctx, d, font);
    ctx.restore();
    ctx.save();
    ctx.translate(60, 300 + H * s + 80);
    ctx.scale(s, s);
    back(ctx, d, font);
    ctx.restore();
  } else {
    front(ctx, d, font);
    ctx.save();
    ctx.translate(0, H + gap);
    back(ctx, d, font);
    ctx.restore();
  }
  return canvas.toDataURL("image/png");
}
