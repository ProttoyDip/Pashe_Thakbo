"use client";

import { Check, Copy } from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";
import { ResourceMini } from "@/components/chat/data";
import { tx, useLang } from "@/components/resources/shared";
import { ageLabels, stepText, tabs, templates, type TabId } from "@/lib/takedown/content";
import { copyText, Title, useTakedownData } from "./shared";

const heading = { eyebrow: { bn: "ধরন অনুযায়ী", en: "By type" }, title: { bn: "আপনার পরিস্থিতি অনুযায়ী পথ", en: "Routes for your situation" } };

function Template({ kind }: { kind: "deepfake" | "warn" }) {
  const lang = useLang();
  const t = templates[kind];
  // the edited text lives only in this component's memory
  const [text, setText] = useState(() => tx(t.text, lang));
  const [lastLang, setLastLang] = useState(lang);
  const [copied, setCopied] = useState(false);
  if (lang !== lastLang) {
    setLastLang(lang);
    setText(tx(t.text, lang));
  }
  const id = `tpl-${kind}`;
  return (
    <div className="flex h-full flex-col rounded-2xl border border-line bg-cream-2 p-3.5">
      <label htmlFor={id} className="text-[15px] font-bold text-heading">{tx(t.title, lang)}</label>
      <p className="text-[12.5px] text-muted">{tx(templates.edit, lang)}</p>
      <textarea id={id} value={text} onChange={(e) => setText(e.target.value)} rows={3} spellCheck={false} autoComplete="off" className="mb-2 mt-2 w-full resize-y rounded-2xl border border-line bg-white px-3.5 py-2.5 text-[14.5px] leading-relaxed text-ink outline-none focus:border-teal" />
      <button
        type="button"
        onClick={async () => {
          if (await copyText(text)) {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }
        }}
        className="mt-auto inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full bg-teal px-4 text-[13.5px] font-bold text-white hover:bg-teal-600"
      >
        {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
        <span aria-live="polite">{copied ? tx(templates.copied, lang) : tx(templates.copy, lang)}</span>
      </button>
    </div>
  );
}

/** ARIA tabs: one panel per harm type, with library resources and ready-made messages. */
export function HarmTabs() {
  const lang = useLang();
  const { byId } = useTakedownData();
  const [active, setActive] = useState<TabId>("intimate");
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let next = -1;
    if (e.key === "ArrowRight") next = (idx + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    setActive(tabs[next].id);
    refs.current[tabs[next].id]?.focus();
  };

  return (
    <section aria-labelledby="harm-title" className="bg-cream-2 py-6 sm:py-8">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Title id="harm-title" eyebrow={tx(heading.eyebrow, lang)} title={tx(heading.title, lang)} />
        <div role="tablist" aria-labelledby="harm-title" className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {tabs.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => {
                refs.current[t.id] = el;
              }}
              id={`tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={active === t.id}
              aria-controls={`panel-${t.id}`}
              tabIndex={active === t.id ? 0 : -1}
              onClick={() => setActive(t.id)}
              onKeyDown={(e) => onKey(e, i)}
              className={`relative isolate min-h-10 shrink-0 overflow-hidden rounded-full border px-4 text-[13.5px] font-semibold transition ${active === t.id ? "border-teal bg-teal text-white shadow-soft" : "border-line bg-white text-teal-dark hover:bg-mint"}`}
            >
              <span className="relative">{tx(t.label, lang)}</span>
            </button>
          ))}
        </div>

        {tabs.map((t) => {
          const res = t.resources.map(byId).filter((r) => !!r);
          return (
            <div key={t.id} id={`panel-${t.id}`} role="tabpanel" aria-labelledby={`tab-${t.id}`} hidden={active !== t.id} tabIndex={0} className="mt-3 rounded-3xl border border-line bg-linear-to-br from-white via-white to-mint/50 p-3 shadow-soft sm:mt-4 sm:p-4">
              <p className="max-w-3xl text-[14.5px] leading-relaxed text-ink">{tx(t.intro, lang)}</p>
              {t.id === "intimate" && (
                <p data-still="true" className="mt-3 max-w-3xl rounded-2xl border border-coral/40 bg-peach px-4 py-2.5 text-[13.5px] font-semibold leading-relaxed text-teal-dark">
                  {lang === "bn"
                    ? `${tx(ageLabels.adult, lang)}: স্টপএনসিআইআই। ${tx(ageLabels.minor, lang)} বা ${tx(ageLabels.unknown, lang)}: টেক ইট ডাউন ও শিশু হেল্পলাইন। ছবি ডাউনলোড বা স্ক্রিনশট করবেন না।`
                    : `${tx(ageLabels.adult, lang)}: StopNCII. ${tx(ageLabels.minor, lang)} or ${tx(ageLabels.unknown, lang).toLowerCase()}: Take It Down and the child helpline. Don't download or screenshot the image.`}
                </p>
              )}
              <div className={`mt-3 grid gap-3 ${t.template ? "lg:grid-cols-[1fr_1fr]" : ""}`}>
                {res.length > 0 && (
                  <div className={`grid gap-2.5 sm:gap-3 sm:auto-rows-fr [&>div]:h-full ${t.template ? "" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
                    {res.map((r) => (
                      <ResourceMini key={r.id} r={r} tone="bg-cream" />
                    ))}
                  </div>
                )}
                {t.template && <Template kind={t.template} />}
              </div>
              {t.pending && (
                <div className="mt-4 max-w-3xl">
                  <p className="rounded-2xl bg-mint px-4 py-3 text-[14px] leading-relaxed text-teal-dark">{tx(stepText.pending.googleBody, lang)}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
