"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { EmergencyList } from "@/components/emergency/EmergencyList";
import { useHelpPath } from "@/lib/helpPath";
import { routes } from "@/lib/routes";
import { PathSwitch } from "./PathSwitch";

/**
 * Step 1 of the real flow: the safety check. Calm and still (a crisis-adjacent screen).
 * "No" goes straight to the emergency screen; nothing the visitor picks is stored or sent.
 */
export function StartFlow() {
  const t = useTranslations();
  const router = useRouter();
  const [path, setPath] = useHelpPath();
  const [answer, setAnswer] = useState<"yes" | "notSure" | null>(null);

  return (
    <div data-still="true" className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="inline-flex rounded-full bg-mint px-3 py-1 text-[13.5px] font-semibold text-teal">{t("start.eyebrow")}</p>

      <div className="mt-5">
        <PathSwitch value={path} onChange={setPath} />
      </div>

      <h1 className="mt-8 text-[clamp(1.8rem,4.5vw,2.4rem)] font-bold leading-tight text-heading">{t(`howTo.preview.safetyQ.${path}`)}</h1>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => setAnswer("yes")}
          aria-pressed={answer === "yes"}
          className={`min-h-14 flex-1 rounded-2xl border-2 px-5 text-[17px] font-semibold ${answer === "yes" ? "border-teal bg-teal text-white" : "border-line bg-white text-teal hover:border-teal"}`}
        >
          {t("howTo.preview.yes")}
        </button>
        <button
          type="button"
          onClick={() => router.push(routes.emergency)}
          className="min-h-14 flex-1 rounded-2xl border-2 border-danger/30 bg-white px-5 text-[17px] font-semibold text-danger hover:border-danger"
        >
          {t("howTo.preview.no")}
        </button>
        <button
          type="button"
          onClick={() => setAnswer("notSure")}
          aria-pressed={answer === "notSure"}
          className={`min-h-14 flex-1 rounded-2xl border-2 px-5 text-[17px] font-semibold ${answer === "notSure" ? "border-teal bg-teal text-white" : "border-line bg-white text-teal hover:border-teal"}`}
        >
          {t("howTo.preview.notSure")}
        </button>
      </div>

      <div aria-live="polite" className="mt-8">
        {answer === "yes" && (
          <div className="rounded-3xl border border-line bg-white p-5">
            <p className="text-[17px] font-bold text-heading">{t("start.yesTitle")}</p>
            <p className="mt-1.5 text-[15.5px] text-ink/85">{t("start.yesBody")}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href={routes.assistant} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-teal px-5 font-semibold text-white">
                {t("start.toBondhu")} <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link href={routes.evidence} className="inline-flex min-h-12 items-center gap-2 rounded-full border-[1.5px] border-teal/60 bg-white px-5 font-semibold text-teal">
                {t("start.toEvidence")}
              </Link>
            </div>
          </div>
        )}
        {answer === "notSure" && (
          <div>
            <p className="mb-3 text-[17px] font-bold text-heading">{t("start.notSureTitle")}</p>
            <EmergencyList compact urgent />
          </div>
        )}
      </div>

      <Link href={routes.help} className="mt-10 inline-flex min-h-12 items-center gap-2 font-semibold text-teal hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("start.back")}
      </Link>
    </div>
  );
}
