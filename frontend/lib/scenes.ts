import type { StaticImageData } from "next/image";
import family from "@/public/illustrations/family.webp";
import banyanBench from "@/public/illustrations/scenes/banyan-bench.webp";
import campusGate from "@/public/illustrations/scenes/campus-gate.webp";
import campusSteps from "@/public/illustrations/scenes/campus-steps.webp";
import campusWalk from "@/public/illustrations/scenes/campus-walk.webp";
import library from "@/public/illustrations/scenes/library.webp";
import noticeBoard from "@/public/illustrations/scenes/notice-board.webp";
import teaStall from "@/public/illustrations/scenes/tea-stall.webp";

/** Illustrated scenes. Alt text and captions live in the dictionaries under `scenes.<key>`. */
export const scenes = {
  teaStall,
  campusWalk,
  library,
  campusSteps,
  banyanBench,
  noticeBoard,
  campusGate,
  family,
} satisfies Record<string, StaticImageData>;

export type SceneKey = keyof typeof scenes;
