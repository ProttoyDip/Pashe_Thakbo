"use client";

import { WifiOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { getJSON } from "@/lib/api/client";

/**
 * Shown while the API behind the page cannot be reached (on the public link: the laptop or ngrok is off).
 * The pages, emergency numbers and quick exit are served without the API, so they keep working.
 * lib/api/client.ts reports every call's outcome as an "api:status" event; while offline this re-checks /api/health.
 */
export function OfflineBanner() {
  const t = useTranslations("offline");
  const [down, setDown] = useState(false);

  useEffect(() => {
    const on = (e: Event) => setDown((e as CustomEvent<string>).detail === "offline");
    window.addEventListener("api:status", on);
    getJSON("/api/health").catch(() => {});
    return () => window.removeEventListener("api:status", on);
  }, []);

  useEffect(() => {
    if (!down) return;
    const id = setInterval(() => getJSON("/api/health").catch(() => {}), 30_000);
    return () => clearInterval(id);
  }, [down]);

  if (!down) return null;
  return (
    <div role="status" className="border-b border-sun/60 bg-sun/40 px-4 py-2.5 text-[14px] leading-snug text-teal-dark">
      <p className="mx-auto flex max-w-6xl items-start gap-2">
        <WifiOff className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />
        <span>{t("body")}</span>
      </p>
    </div>
  );
}
