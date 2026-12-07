"use client";

import { motion } from "motion/react";
import Image from "next/image";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { SectionTitle } from "@/components/resources/shared";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { publishable } from "@/lib/chat/plan";
import type { Platform, Resource } from "@/lib/resources/types";

type Data = { byId: (id: string) => Resource | undefined; platforms: Platform[]; platformById: (id: string) => Platform | undefined };
const Ctx = createContext<Data | null>(null);

/** Verified library handed down from the server page. Only publishable resources are exposed. */
export function TakedownData({ resources, platforms, children }: { resources: Resource[]; platforms: Platform[]; children: ReactNode }) {
  const value = useMemo(() => {
    const res = new Map(resources.filter(publishable).map((r) => [r.id, r]));
    const plat = new Map(platforms.map((p) => [p.id, p]));
    return { byId: (id: string) => res.get(id), platforms: platforms.filter(platformReady), platformById: (id: string) => plat.get(id) };
  }, [resources, platforms]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTakedownData(): Data {
  const v = useContext(Ctx);
  if (!v) throw new Error("TakedownData missing");
  return v;
}

export const platformReady = (p?: Platform | null): p is Platform =>
  !!p && (p.status === "verified" || p.status === "general") && !!p.source?.url && !!p.checkedOn && p.steps.length > 0;

/** Section title that fades up once when it first scrolls into view. */
export function Title(props: { id: string; eyebrow?: string; title: string; sub?: string }) {
  const reduce = useReducedMotionSafe();
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "0px 0px -60px 0px" }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
      <SectionTitle {...props} />
    </motion.div>
  );
}

/** Save text to the visitor's own device. Nothing leaves the browser. */
export function downloadText(name: string, text: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** The visitor's watercolour polaroids (frame + tape are part of the image); caption sits in the white strip. */
export const photos = {
  laptop: "/illustrations/takedown/laptop-help.webp",
  friends: "/illustrations/takedown/friends-path.webp",
  tea: "/illustrations/takedown/tea-break.webp",
} as const;

export function Polaroid({ src, cap, tilt = 0, sizes, priority, className = "", capClass = "text-[clamp(0.85rem,1.6vw,1.2rem)]" }: { src: string; cap: string; tilt?: number; sizes: string; priority?: boolean; className?: string; capClass?: string }) {
  return (
    <figure className={`em-polaroid relative drop-shadow-[0_18px_22px_rgb(23_63_60/0.22)] ${className}`} style={{ ["--tilt" as string]: `${tilt}deg` }}>
      <Image src={src} alt="" width={640} height={808} sizes={sizes} priority={priority} className="h-auto w-full" />
      <figcaption className={`absolute inset-x-[8%] bottom-[5%] truncate text-center font-hand leading-tight ${capClass} text-teal-dark`}>{cap}</figcaption>
    </figure>
  );
}
