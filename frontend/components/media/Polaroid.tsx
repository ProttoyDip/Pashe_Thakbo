"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { scenes, type SceneKey } from "@/lib/scenes";

/** A taped polaroid print with a handwritten caption. */
export function Polaroid({ scene, tape = "bg-[#f7e5ae]/80", sizes }: { scene: SceneKey; tape?: string; sizes: string }) {
  const t = useTranslations("scenes");
  return (
    <figure className="relative rounded-md bg-white p-2.5 pb-3 shadow-[0_24px_50px_-22px_rgb(23_63_60/0.55),0_4px_10px_-4px_rgb(23_63_60/0.2)]">
      {/* washi tape */}
      <span aria-hidden="true" className={`absolute -top-3 left-1/2 h-6 w-20 -translate-x-1/2 -rotate-3 rounded-[3px] ${tape} shadow-[0_1px_2px_rgb(0_0_0/0.08)]`} />
      <div className="overflow-hidden rounded-sm">
        <Image
          src={scenes[scene]}
          alt={t(`${scene}.alt`)}
          sizes={sizes}
          className="aspect-4/3 h-auto w-full select-none object-cover transition-transform duration-700 group-hover:scale-105"
          draggable={false}
        />
      </div>
      <figcaption className="px-1 pt-2.5 text-center font-hand text-[1.15rem] leading-tight text-teal-dark">{t(`${scene}.caption`)}</figcaption>
    </figure>
  );
}
