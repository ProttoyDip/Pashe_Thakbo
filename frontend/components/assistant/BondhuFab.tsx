"use client";

import { Phone } from "lucide-react";
import { motion, useMotionValue, useSpring } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { CrisisScreen } from "@/components/agent/ui";
import { StoryHome, useChat } from "@/components/agent/StoryHome";
import { Sheet } from "@/components/chat/Overlays";
import { QuickExitButton } from "@/components/layout/QuickExit";
import { useFinePointer } from "@/hooks/useFinePointer";
import { useIsCrisisScreen } from "@/hooks/useIsCrisisScreen";
import { keepPanelOpen, setChat } from "@/lib/chat/conversation";
import { pointerGate } from "@/lib/motion/rules";
import { routes } from "@/lib/routes";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";

const HOLD_MS = 1000;
const RING = 2 * Math.PI * 34;
const DRAG_PX = 8;
const EDGE = 8;
/** Where the visitor dropped Bondhu — kept in memory for the visit (survives page changes, not reloads). */
const saved = { x: 0, y: 0 };

/** True while a text field has focus on a touch screen: the on-screen keyboard is up. */
function useTyping() {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    if (!window.matchMedia("(pointer: coarse)").matches) return;
    const check = () => {
      const el = document.activeElement as HTMLElement | null;
      const type = el instanceof HTMLInputElement ? el.type : "";
      setTyping(!!el && (el.isContentEditable || el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && !["checkbox", "radio", "button", "submit", "file", "range"].includes(type))));
    };
    const later = () => setTimeout(check, 0);
    document.addEventListener("focusin", check);
    document.addEventListener("focusout", later);
    return () => {
      document.removeEventListener("focusin", check);
      document.removeEventListener("focusout", later);
    };
  }, []);
  return typing;
}

/**
 * Bondhu: tap → the chat panel over the page (the same conversation as /assistant); hold 1 s → emergency screen.
 * It never calls or messages anyone. Keyboard: Enter/Space opens the chat; a visible "Emergency help" link appears on focus.
 */
export function BondhuFab() {
  const t = useTranslations("bondhu");
  const router = useRouter();
  const pathname = usePathname();
  const reduce = useReducedMotionSafe() ?? false;
  const fine = useFinePointer();
  const still = useIsCrisisScreen() || reduce;
  const typing = useTyping();
  const { danger } = useChat();
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(pathname);
  // following a link out of the panel closes it; the conversation stays
  if (open && openedAt !== pathname) setOpen(false);
  // the crisis screen replaces the panel; dismissing it leaves the panel closed
  if (open && !keepPanelOpen(open, danger)) setOpen(false);
  const openPanel = () => {
    setOpenedAt(pathname);
    setOpen(true);
  };

  // "এখন সাহায্য চাই" and other chat links ask for the panel (lib/chat/conversation.ts openChat)
  useEffect(() => {
    const onOpen = (e: Event) => {
      e.preventDefault();
      setOpenedAt(window.location.pathname);
      setOpen(true);
    };
    window.addEventListener("bondhu:open", onOpen);
    return () => window.removeEventListener("bondhu:open", onOpen);
  }, []);

  const [progress, setProgress] = useState(0);
  const holdStart = useRef<number | null>(null);
  const raf = useRef<number | null>(null);
  const fired = useRef(false);
  const [gate] = useState(pointerGate);
  const btnRef = useRef<HTMLButtonElement>(null);

  // dragging: offset from the default bottom-right corner
  const posX = useMotionValue(saved.x);
  const posY = useMotionValue(saved.y);
  const drag = useRef<{ px: number; py: number; ox: number; oy: number; left: number; top: number; w: number; h: number; moved: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);

  /** Keep the button fully on screen. */
  const clampTo = (x: number, y: number) => {
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return { x, y };
    const baseLeft = r.left - posX.get();
    const baseTop = r.top - posY.get();
    const cx = Math.min(Math.max(x, EDGE - baseLeft), window.innerWidth - EDGE - r.width - baseLeft);
    const cy = Math.min(Math.max(y, EDGE - baseTop), window.innerHeight - EDGE - r.height - baseTop);
    return { x: cx, y: cy };
  };
  const moveTo = (x: number, y: number) => {
    const c = clampTo(x, y);
    posX.set(c.x);
    posY.set(c.y);
    saved.x = c.x;
    saved.y = c.y;
  };

  // stay on screen when the window is resized or the phone rotates
  useEffect(() => {
    const onResize = () => moveTo(posX.get(), posY.get());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // eyes follow the pointer (ordinary pages only)
  const ex = useMotionValue(0);
  const ey = useMotionValue(0);
  const eyeX = useSpring(ex, { stiffness: 260, damping: 22 });
  const eyeY = useSpring(ey, { stiffness: 260, damping: 22 });

  // when the cursor leaves the window (or rests for a while) Bondhu gently closes its eyes;
  // they open and follow again as soon as the cursor moves
  const [away, setAway] = useState(false);
  useEffect(() => {
    if (still || !fine) {
      ex.set(0);
      ey.set(0);
      return;
    }
    let idle: number | undefined;
    const rest = () => {
      ex.set(0);
      ey.set(0);
      setAway(true);
    };
    const onMove = (e: globalThis.PointerEvent) => {
      setAway(false);
      window.clearTimeout(idle);
      idle = window.setTimeout(rest, 4000);
      const r = btnRef.current?.getBoundingClientRect();
      if (!r) return;
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      // look clearly towards the cursor even when it is close; only right on the face do the eyes centre
      const k = Math.min(1, d / 36);
      ex.set((dx / d) * 3.2 * k);
      ey.set((dy / d) * 3 * k);
      // keep the eyes open while the cursor is near Bondhu
      if (d < 260) window.clearTimeout(idle);
    };
    const onOut = (e: globalThis.MouseEvent) => {
      if (!e.relatedTarget) rest(); // the cursor left the browser window
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("mouseout", onOut);
    window.addEventListener("blur", rest);
    return () => {
      window.clearTimeout(idle);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseout", onOut);
      window.removeEventListener("blur", rest);
    };
  }, [still, fine, ex, ey]);
  const closed = away && !still && fine;

  useEffect(() => () => {
    if (raf.current) cancelAnimationFrame(raf.current);
  }, []);

  const reset = () => {
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = null;
    holdStart.current = null;
    setProgress(0);
  };

  const tick = (now: number) => {
    if (holdStart.current === null) return;
    const p = Math.min(1, Math.max(0, now - holdStart.current) / HOLD_MS);
    setProgress(p);
    if (p >= 1) {
      fired.current = true;
      reset();
      router.push(routes.emergency);
      return;
    }
    raf.current = requestAnimationFrame(tick);
  };

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || !gate.down(e.pointerId)) return; // a second finger is ignored
    e.currentTarget.setPointerCapture(e.pointerId); // a wobble during the hold still counts
    fired.current = false;
    holdStart.current = e.timeStamp;
    if (raf.current) cancelAnimationFrame(raf.current); // never two hold loops
    raf.current = requestAnimationFrame(tick);
    const r = e.currentTarget.getBoundingClientRect();
    drag.current = { px: e.clientX, py: e.clientY, ox: posX.get(), oy: posY.get(), left: r.left, top: r.top, w: r.width, h: r.height, moved: false };
  };

  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || !gate.is(e.pointerId)) return;
    const dx = e.clientX - d.px;
    const dy = e.clientY - d.py;
    if (!d.moved && Math.hypot(dx, dy) < DRAG_PX) return; // small wobble: still a tap / hold
    if (!d.moved) {
      d.moved = true;
      reset(); // moving cancels the hold-for-emergency
      setDragging(true);
    }
    moveTo(d.ox + dx, d.oy + dy);
  };

  const onPointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    if (!gate.up(e.pointerId)) return;
    const started = holdStart.current;
    const moved = drag.current?.moved;
    drag.current = null;
    reset();
    setDragging(false);
    if (moved) return; // it was a drag, not a tap
    if (started !== null && !fired.current) openPanel();
  };

  // keyboard: arrow keys move Bondhu when it has focus
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const step = e.shiftKey ? 64 : 24;
    const map: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const m = map[e.key];
    if (!m) return;
    e.preventDefault();
    moveTo(posX.get() + m[0], posY.get() + m[1]);
  };

  // Keyboard activation (detail === 0) opens chat; pointer clicks are handled above.
  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (e.detail === 0) openPanel();
  };

  const holding = progress > 0;

  // already in the chat — the floating shortcut would only duplicate it
  if (pathname === routes.assistant) return null;
  return (
    <>
    {/* outside the moving wrapper: a transformed parent would trap these fixed layers */}
    {danger && <CrisisScreen danger={danger} onClose={() => setChat({ danger: null })} />}
    <Sheet open={open && !danger} onClose={() => setOpen(false)} title={t("panelTitle")} wide bare actions={<QuickExitButton />}>
      <StoryHome panel />
    </Sheet>
    <motion.div
      style={{ x: posX, y: posY }}
      // phones: 1 rem plus the safe area; larger screens: 1.5 rem
      className={`group/bondhu fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-[calc(1rem+env(safe-area-inset-right))] z-40 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6 ${typing || open ? "hidden" : ""}`}
    >
      <Link
        href={routes.emergency}
        className="pointer-events-none flex translate-y-1 items-center gap-1.5 rounded-full bg-teal-dark px-4 py-2 text-[14px] font-semibold text-white opacity-0 shadow-lift transition focus:pointer-events-auto focus:translate-y-0 focus:opacity-100 group-focus-within/bondhu:pointer-events-auto group-focus-within/bondhu:translate-y-0 group-focus-within/bondhu:opacity-100"
      >
        <Phone className="size-4" aria-hidden="true" />
        {t("emergency")}
      </Link>

      <span
        role="tooltip"
        id="bondhu-hint"
        className="pointer-events-none hidden max-w-60 rounded-2xl border border-line bg-white px-3.5 py-2 text-[13px] leading-snug text-ink opacity-0 shadow-lift transition group-hover/bondhu:opacity-100 sm:block"
      >
        {holding ? t("holding") : t("hint")}
      </span>

      <motion.button
        ref={btnRef}
        type="button"
        aria-label={t("label")}
        aria-describedby="bondhu-hint"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={(e) => {
          if (!gate.up(e.pointerId)) return;
          drag.current = null;
          setDragging(false);
          reset();
        }}
        onKeyDown={onKeyDown}
        onClick={onClick}
        onContextMenu={(e) => e.preventDefault()}
        animate={still || dragging ? { y: 0, scale: dragging ? 1.08 : 1 } : { y: [0, -5, 0], scale: 1 }}
        transition={still || dragging ? { duration: 0.15 } : { duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className={`relative grid size-12 touch-none select-none place-items-center rounded-full outline-offset-4 [-webkit-touch-callout:none] ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
      >
        {/* hold progress ring */}
        <svg viewBox="0 0 76 76" className="absolute -inset-1 size-14 -rotate-90" aria-hidden="true">
          <circle cx="38" cy="38" r="34" fill="none" stroke="rgb(23 111 101 / 0.15)" strokeWidth="4" />
          <circle
            cx="38"
            cy="38"
            r="34"
            fill="none"
            stroke="#c62828"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={RING}
            strokeDashoffset={RING * (1 - progress)}
          />
        </svg>
        {/* face */}
        <span
          className="relative grid size-11 place-items-center rounded-full ring-2 ring-white shadow-[0_12px_26px_-10px_rgb(22_75_73/0.8),inset_0_-4px_0_rgb(0_0_0/0.15)] transition-colors duration-200"
          style={{ background: holding ? `color-mix(in srgb, #c62828 ${Math.round(progress * 100)}%, #164b49)` : "#164b49" }}
        >
          <span className="absolute left-1.5 top-1.5 size-2 rounded-full bg-white/15" aria-hidden="true" />
          <span className="flex gap-1.5" aria-hidden="true">
            {[0, 1].map((i) => (
              <span key={i} className="relative grid h-3 w-2.5 place-items-center">
                {/* open eye: white with a pupil that follows the cursor */}
                <motion.span
                  className="absolute inset-0 grid place-items-center rounded-full bg-white"
                  initial={false}
                  animate={{ scaleY: closed ? 0.1 : 1, opacity: closed ? 0 : 1 }}
                  transition={{ duration: 0.25, ease: "easeInOut" }}
                >
                  <motion.span className="block size-1 rounded-full bg-teal-dark" style={{ x: eyeX, y: eyeY }} />
                </motion.span>
                {/* closed, content eye: a soft upward curve */}
                <motion.svg
                  viewBox="0 0 14 8"
                  className="absolute left-1/2 top-1/2 w-2.5 -translate-x-1/2 -translate-y-1/2"
                  initial={false}
                  animate={{ opacity: closed ? 1 : 0, scaleY: closed ? 1 : 0.3 }}
                  transition={{ duration: 0.25, delay: closed ? 0.15 : 0 }}
                >
                  <path d="M1.5 6.5 Q7 0.5 12.5 6.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
                </motion.svg>
              </span>
            ))}
          </span>
          <span className="absolute bottom-2.5 h-1 w-2.5 rounded-b-full border-[1.5px] border-t-0 border-white/85" aria-hidden="true" />
          <span className="absolute bottom-3 left-2 size-1 rounded-full bg-coral/70" aria-hidden="true" />
          <span className="absolute bottom-3 right-2 size-1 rounded-full bg-coral/70" aria-hidden="true" />
        </span>
      </motion.button>
    </motion.div>
    </>
  );
}
