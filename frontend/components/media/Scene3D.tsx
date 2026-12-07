"use client";

import { Heart } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import { TiltCard } from "@/components/animations/TiltCard";
import { scenes, type SceneKey } from "@/lib/scenes";

type Scene3DProps = {
  scene: SceneKey;
  /** Resting 3D angle in degrees (positive turns the right edge away). Flattens on hover. */
  turn?: number;
  caption?: boolean;
  /** Which back plate colours to stack behind the picture. */
  plates?: [string, string];
  sizes?: string;
  preload?: boolean;
  className?: string;
  imgClassName?: string;
};

/**
 * A picture presented as a small 3D object: a stack of tinted "paper" plates behind it,
 * a resting turn that straightens on hover, pointer tilt, a glossy shine sweep and a
 * floating caption chip. Under reduced motion it stays a still, slightly turned card.
 */
export function Scene3D({
  scene,
  turn = 0,
  caption = true,
  plates = ["#DCECE5", "#FCEDE5"],
  sizes = "(min-width: 1024px) 40vw, 90vw",
  preload,
  className = "",
  imgClassName = "",
}: Scene3DProps) {
  const t = useTranslations("scenes");
  const style = { "--turn": `${turn}deg` } as CSSProperties;

  return (
    <figure
      style={style}
      className={`group/scene relative [transform:perspective(1400px)_rotateY(var(--turn))_rotateX(2deg)] transition-transform duration-700 ease-out hover:[transform:perspective(1400px)_rotateY(0deg)_rotateX(0deg)] ${className}`}
    >
      <TiltCard max={7} className="rounded-[26px]" glow="rgb(255 255 255 / 0.25)">
        <div className="relative transform-3d">
          {/* stacked paper plates behind the picture */}
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-[26px] transition-transform duration-700 group-hover/scene:translate-x-4 group-hover/scene:translate-y-4"
            style={{ background: plates[0], transform: "translate3d(14px, 14px, -40px) rotate(2.5deg)" }}
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-[26px] transition-transform duration-700"
            style={{ background: plates[1], transform: "translate3d(-10px, 8px, -20px) rotate(-2deg)" }}
          />

          {/* the picture */}
          <div className="relative overflow-hidden rounded-[22px] border-[5px] border-white bg-white shadow-[0_30px_60px_-28px_rgb(23_63_60/0.55),0_8px_18px_-10px_rgb(23_63_60/0.25)]">
            <Image
              src={scenes[scene]}
              alt={t(`${scene}.alt`)}
              sizes={sizes}
              preload={preload}
              className={`aspect-4/3 h-auto w-full select-none object-cover transition-transform duration-[1.2s] ease-out group-hover/scene:scale-[1.06] ${imgClassName}`}
              draggable={false}
            />
            {/* glossy shine that sweeps across on hover */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.35),transparent)] opacity-0 transition-[transform,opacity] duration-1000 group-hover/scene:translate-x-[320%] group-hover/scene:opacity-100"
            />
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[17px] ring-1 ring-inset ring-black/5" />
          </div>

          {caption && (
            <figcaption
              className="absolute -bottom-4 left-5 inline-flex max-w-[85%] items-center gap-1.5 rounded-full border border-line bg-white/95 px-3.5 py-1.5 text-[13.5px] font-semibold text-heading shadow-lift backdrop-blur"
              style={{ transform: "translateZ(50px)" }}
            >
              <Heart className="size-3.5 shrink-0 fill-coral text-coral" aria-hidden="true" />
              <span className="truncate">{t(`${scene}.caption`)}</span>
            </figcaption>
          )}
        </div>
      </TiltCard>
    </figure>
  );
}
