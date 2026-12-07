"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { routes } from "@/lib/routes";

export default function NotFound() {
  const t = useTranslations();
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
      <h1 className="font-bangla text-4xl font-bold text-heading">{t("notFound.title")}</h1>
      <p className="mt-3 text-[17px] text-muted">{t("notFound.body")}</p>
      <Link href={routes.home} className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-full bg-teal px-6 font-semibold text-white">
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("pending.home")}
      </Link>
    </div>
  );
}
