"use client";

import { Phone } from "lucide-react";
import { useEffect, useState } from "react";
import { getJSON, postJSON, type AbuseCode, type S } from "@/lib/api/client";
import { setMemory, useMemory } from "@/lib/api/memory";
import { bi, Busy, card, Page, Refusal, ReviewBadge, SourceLink, tx, useLang, useT } from "./ui";
import { digits } from "@/lib/i18n/digits";

/** Laws, rights and services, all from the library behind the API (source + checked date on every row). */
export function LegalScreen() {
  const lang = useLang();
  const t = useT();
  const mem = useMemory();
  const [entries, setEntries] = useState<S["LegalEntry"][] | null>(null);
  const [services, setServices] = useState<S["LegalService"][] | null>(null);
  const [cards, setCards] = useState<S["Card"][]>([]);
  const [plan, setPlan] = useState<S["PlanOut"] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    getJSON<S["LegalEntry"][]>("/api/legal/entries").then(setEntries, setError);
    getJSON<S["LegalService"][]>("/api/legal/services").then(setServices, setError);
    getJSON<S["Card"][]>("/api/cards").then((c) => setCards([...c].sort((a, b) => a.order - b.order)), setError);
  }, []);

  async function laws(code: AbuseCode) {
    setBusy(true);
    setError(null);
    try {
      setMemory({ abuseCode: code });
      setPlan(await postJSON<S["PlanOut"]>("/api/plan", { abuseCode: code, who: "self", age: mem.ageBand } satisfies S["PlanIn"]));
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  const h2 = "mt-8 text-[20px] font-bold text-heading";
  return (
    <Page title={bi("আইন ও আপনার অধিকার", "The law and your rights")} intro={bi("প্রতিটি তথ্যের সাথে তার উৎস ও যাচাইয়ের তারিখ আছে। আইনি সিদ্ধান্তের আগে আইনজীবীর সাথে কথা বলুন — বিনামূল্যে আইনি সহায়তা: 16699।", "Every item shows its source and the date it was checked. Talk to a lawyer before a legal decision. Free legal aid: 16699.")}>
      {error ? <Refusal error={error} /> : null}

      <h2 className={h2}>{t(bi("ঘটনার ধরন অনুযায়ী আইন", "Laws for your situation"))}</h2>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {cards.map((c) => (
          <button key={c.code} type="button" disabled={busy} aria-pressed={mem.abuseCode === c.code} onClick={() => laws(c.code)} className={`min-h-12 rounded-2xl border px-3 py-2 text-left text-[15px] font-semibold ${mem.abuseCode === c.code && plan ? "border-teal bg-mint" : "border-line bg-white"} text-heading`}>
            {tx(c.name, lang)}
          </button>
        ))}
      </div>
      {busy && <Busy>{t(bi("আইনগুলো আনছি…", "Loading the laws…"))}</Busy>}
      {plan && [...plan.laws, ...plan.procedure].map((l) => <LawCard key={l.id} law={l} />)}

      <h2 className={h2}>{t(bi("আপনার অধিকার", "Your rights"))}</h2>
      {!entries && !error && <Busy>{t(bi("লোড হচ্ছে…", "Loading…"))}</Busy>}
      {entries?.map((e) => (
        <div key={e.id} className={card}>
          <h3 className="text-[17px] font-semibold text-heading">{tx(e.title, lang)}</h3>
          <p className="mt-1 text-[15.5px] leading-relaxed">{tx(e.claim, lang)}</p>
          {e.steps && <p className="mt-1 text-[15px] text-muted">{tx(e.steps, lang)}</p>}
          <p className="mt-2"><SourceLink url={e.source?.url} label={e.source?.authority} checkedOn={e.checkedOn} /></p>
          <ReviewBadge status={e.reviewStatus} />
        </div>
      ))}

      <h2 className={h2}>{t(bi("যেখানে সাহায্য পাবেন", "Where to get help"))}</h2>
      {services?.map((s) => (
        <div key={s.id} className={card}>
          <h3 className="text-[17px] font-semibold text-heading">{tx(s.name, lang)}</h3>
          {s.provides && <p className="mt-1 text-[15px] text-muted">{tx(s.provides, lang)}</p>}
          {s.phone && (
            <a href={`tel:${s.phone.replace(/[^\d+]/g, "")}`} className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-full bg-teal px-4 text-[16px] font-bold text-white">
              <Phone className="size-4" aria-hidden="true" /> {digits(s.phone, lang)}
            </a>
          )}
          {s.hours && <p className="mt-1 text-[14px] text-muted">{tx(s.hours, lang)}</p>}
          <p className="mt-2"><SourceLink url={s.source?.url ?? s.website} label={s.source?.authority} checkedOn={s.checkedOn} /></p>
          <ReviewBadge status={s.reviewStatus} />
        </div>
      ))}
    </Page>
  );
}

function LawCard({ law }: { law: S["Law"] }) {
  const lang = useLang();
  const t = useT();
  const quote = law.quote?.[lang] || law.quote?.bn || law.quote?.en;
  return (
    <div className={card}>
      <h3 className="text-[17px] font-semibold text-heading">
        {law.name}
        {law.section ? `, ${law.section}` : ""}
      </h3>
      <p className="mt-1 text-[15.5px] leading-relaxed">{tx(law.summary, lang)}</p>
      {quote && (
        <blockquote className="mt-2 border-l-4 border-sage pl-3 text-[15px] italic">
          <span className="not-italic text-[13px] font-semibold text-muted">{t(bi("আইনের ভাষায়:", "In the law's words:"))} </span>“{quote}”
        </blockquote>
      )}
      {law.maxPenalty && <p className="mt-1 text-[14.5px] text-muted">{t(bi("সর্বোচ্চ শাস্তি:", "Maximum penalty:"))} {law.maxPenalty}</p>}
      <p className="mt-2"><SourceLink url={law.source?.url ?? law.sourceUrl} label={law.source?.authority} checkedOn={law.checkedOn} /></p>
      <ReviewBadge status={law.reviewStatus} />
    </div>
  );
}
