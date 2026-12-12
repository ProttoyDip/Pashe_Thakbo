"use client";

import { BookMarked, ExternalLink, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { isListed, isPublishable, shownStatus, type LegalDocument } from "@/lib/legal/types";
import { documentCategories, documentIds } from "@/lib/legal/topics";
import { ReviewNotice, SectionHeading, SourceChips, StatusBadge, pick, useLang } from "./shared";

/** Book-spine colours (brand tokens only). */
const spineTones = ["bg-teal text-sun", "bg-coral text-[#0e3533]", "bg-sun text-teal-dark", "bg-teal-dark text-mint", "bg-mint text-teal-dark", "bg-peach text-teal-dark"];

type Row = { id: string; categoryId: string; name: string; doc?: LegalDocument };

/**
 * Laws & documents. Published library rows show official names, type, authority, link, date and
 * reviewer. The candidate documents (still being verified by the law & referral lead) are listed
 * by the names provided, marked "under review", with no link, section or penalty text.
 */
export function DocumentLibrary({ documents }: { documents: LegalDocument[] }) {
  const t = useTranslations("legalPage");
  const lang = useLang();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("all");

  const rows: Row[] = useMemo(() => {
    const published = documents.filter(isListed).map((d) => ({ id: d.id, categoryId: d.categoryId, name: d.name[lang], doc: d }));
    const known = new Set(published.map((r) => r.id));
    const candidates = documentIds
      .filter((id) => !known.has(id))
      .map((id) => ({ id, categoryId: t(`docs.candidates.${id}.cat`), name: t(`docs.candidates.${id}.name`) }));
    return [...published, ...candidates];
  }, [documents, lang, t]);

  const [sel, setSel] = useState<string | null>(null);
  const shown = rows.filter((r) => (cat === "all" || r.categoryId === cat) && r.name.toLowerCase().includes(q.trim().toLowerCase()));

  const current = shown.find((r) => r.id === sel);

  return (
    <section aria-labelledby="docs-title" className="mx-auto max-w-384 px-4 pt-14 sm:px-6 lg:px-10 lg:pt-20 xl:px-18">
      <SectionHeading id="docs-title" title={t("docs.title")} subtitle={t("docs.subtitle")} />
      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative block lg:w-80">
          <span className="sr-only">{t("docs.search")}</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("docs.search")} className="w-full rounded-full border border-line bg-white py-2.5 pl-10 pr-4 text-[15px] text-ink outline-none focus:border-teal focus:ring-4 focus:ring-teal/10" />
        </label>
        <div className="-mx-4 flex gap-2 overflow-x-auto overflow-y-hidden px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
          {["all", ...documentCategories].map((c) => (
            <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors ${cat === c ? "border-teal bg-teal text-white" : "border-line bg-white text-teal hover:border-teal/40"}`}>
              {c === "all" ? t("docs.all") : t(`docs.cats.${c as (typeof documentCategories)[number]}`)}
            </button>
          ))}
        </div>
      </div>

      {/* the bookshelf */}
      <p className="mt-6 text-[13px] font-medium text-coral-ink">{t("docs.shelfHint")}</p>
      <div className="relative mt-3">
        <div className="-mx-4 overflow-x-auto overflow-y-hidden px-4 pb-2">
          <ul className="flex w-full min-w-max items-end justify-center gap-3 px-2 pt-6" style={{ perspective: 900 }}>
            <AnimatePresence initial={false}>
              {shown.map((r, i) => {
                const isSel = sel === r.id;
                const tone = spineTones[i % spineTones.length];
                return (
                  <motion.li key={r.id} layout className="min-w-[4.6rem] max-w-36 flex-1" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ duration: 0.3, delay: i * 0.04 }}>
                    <button
                      type="button"
                      aria-pressed={isSel}
                      onClick={() => setSel(isSel ? null : r.id)}
                      title={r.name}
                      className={`group relative flex h-60 w-full flex-col items-center justify-between rounded-t-lg rounded-b-sm px-2 py-3 shadow-[inset_-6px_0_0_rgb(0_0_0/0.12),0_10px_16px_-10px_rgb(22_75_73/0.6)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${tone} ${isSel ? "-translate-y-6 transform-[rotateY(-18deg)]" : "hover:-translate-y-3"}`}
                      style={{ height: `${13 + (i % 3) * 1.2}rem` }}
                    >
                      <span aria-hidden="true" className="h-1 w-9 rounded bg-current opacity-40" />
                      <span className="line-clamp-4 max-h-40 text-[13px] font-bold leading-tight [writing-mode:vertical-rl] rotate-180">{r.name}</span>
                      <BookMarked className="size-4 opacity-80" aria-hidden="true" />
                    </button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        </div>
        {/* shelf board */}
        <div aria-hidden="true" className="h-4 rounded-b-xl bg-teal-dark shadow-[0_14px_20px_-12px_rgb(22_75_73/0.7)]" />
      </div>
      {shown.length === 0 && <p className="mt-6 text-center text-[15px] text-muted">{t("docs.none")}</p>}

      {/* details of the book taken off the shelf */}
      <AnimatePresence mode="wait">
        {current ? (
          <motion.article
            key={current.id}
            initial={{ opacity: 0, y: 16, rotateX: -10 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 grid gap-4 rounded-3xl border border-line bg-white p-5 shadow-soft sm:p-6 md:grid-cols-[1fr_1.2fr]"
          >
            <div>
              <h3 className="text-[18px] font-bold leading-snug text-heading">{current.name}</h3>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <StatusBadge status={shownStatus(current.doc)} />
                <span className="rounded-full bg-sage px-2.5 py-0.5 text-[12px] font-semibold text-teal-dark">
                  {t("docs.type")}: {current.doc ? current.doc.docType[lang] : t("docs.act")}
                </span>
                <span className="rounded-full bg-peach px-2.5 py-0.5 text-[12px] font-semibold text-teal-dark">{t(`docs.cats.${current.categoryId as (typeof documentCategories)[number]}`)}</span>
              </div>
            </div>
            <div>
              {current.doc && isPublishable(current.doc) ? (
                <>
                  {current.doc.note && <p className="mb-3 rounded-2xl bg-sun/35 px-3.5 py-2.5 text-[14px] leading-relaxed text-teal-dark">{current.doc.note[lang]}</p>}
                  <p className="text-[13.5px] text-muted">
                    {t("docs.authority")}: {pick(current.doc.source?.authority, lang)}
                  </p>
                  <SourceChips item={current.doc} />
                  <a href={current.doc.source?.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-teal px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-teal-600">
                    {t("docs.open")}
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                </>
              ) : (
                <ReviewNotice />
              )}
            </div>
          </motion.article>
        ) : (
          shown.length > 0 && (
            <motion.p key="pick" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-6 rounded-2xl border border-dashed border-teal/30 bg-white/60 px-4 py-6 text-center text-[15px] font-semibold text-teal">
              {t("docs.pick")}
            </motion.p>
          )
        )}
      </AnimatePresence>
    </section>
  );
}
