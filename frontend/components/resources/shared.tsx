"use client";

import {
  AtSign, Baby, Camera, FileText, Flag, Flower2, HeartHandshake, ImageOff, LockKeyhole, MessageCircle, Music, Phone,
  Play, Scale, School, Send, Siren, ThumbsUp, User, Users, Video, type LucideIcon,
} from "lucide-react";
import { highlight } from "@/lib/resources/search";
import type { Bi } from "@/lib/legal/types";
import { useLang, type Lang } from "@/components/legal/shared";

export { useLang };
export type { Lang };

export const resIcons: Record<string, LucideIcon> = {
  Siren, Scale, ImageOff, Flag, LockKeyhole, FileText, HeartHandshake, School, Flower2, Baby, User, Users,
  ThumbsUp, Camera, MessageCircle, Phone, Music, Play, Send, Video, AtSign,
};

export const tx = (v: Bi | null | undefined, lang: Lang) => (v ? v[lang] : "");

/** Safe highlighting of matched search terms (text nodes only, never HTML). */
export function Hl({ text, q }: { text: string; q: string }) {
  if (!q.trim()) return <>{text}</>;
  return (
    <>
      {highlight(text, q).map((p, i) =>
        p.hit ? (
          <mark key={i} className="rounded bg-sun px-0.5 text-teal-dark">
            {p.t}
          </mark>
        ) : (
          <span key={i}>{p.t}</span>
        ),
      )}
    </>
  );
}

/** Print only the element marked `data-print-area` (reuses the global print-checklist rules). */
export function printArea(el: HTMLElement | null) {
  if (!el) return;
  document.querySelectorAll("[data-print-area]").forEach((n) => n.removeAttribute("data-print-area"));
  el.setAttribute("data-print-area", "");
  const html = document.documentElement;
  html.classList.add("print-checklist");
  const done = () => {
    html.classList.remove("print-checklist");
    el.removeAttribute("data-print-area");
    window.removeEventListener("afterprint", done);
  };
  window.addEventListener("afterprint", done);
  window.print();
}

export function SectionTitle({ id, eyebrow, title, sub }: { id: string; eyebrow?: string; title: string; sub?: string }) {
  return (
    <div className="max-w-3xl">
      {eyebrow && (
        <p className="flex w-fit items-center gap-2 rounded-full bg-mint px-3 py-1 text-[13px] font-semibold text-teal">
          <span className="size-1.5 rounded-full bg-coral" aria-hidden="true" />
          {eyebrow}
        </p>
      )}
      <h2 id={id} className="mt-2 text-[clamp(1.5rem,2.6vw,2.1rem)] font-bold leading-tight text-heading">
        {title}
      </h2>
      {sub && <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{sub}</p>}
    </div>
  );
}
