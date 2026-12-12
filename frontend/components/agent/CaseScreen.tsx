"use client";

import { useEffect, useState } from "react";
import { ApiRefusal, dangerOf, getJSON, getSession, postJSON, resetSession, type AbuseCode, type Danger, type S } from "@/lib/api/client";
import { setMemory, useMemory } from "@/lib/api/memory";
import { bi, btn, Busy, card, CopyButton, CrisisScreen, field, Page, Refusal, SourceLink, tx, useLang, useT } from "./ui";
import { digits } from "@/lib/i18n/digits";

export function CaseScreen() {
  const lang = useLang();
  const t = useT();
  const mem = useMemory();
  const [summary, setSummary] = useState(mem.story);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [cards, setCards] = useState<S["Card"][]>([]);
  const [questions, setQuestions] = useState<S["CaseQuestion"][]>([]);
  const [file, setFile] = useState<S["CaseFile"] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [danger, setDanger] = useState<Danger | null>(null);

  useEffect(() => {
    getJSON<S["Card"][]>("/api/cards").then((c) => setCards([...c].sort((a, b) => a.order - b.order)), () => setCards([]));
  }, []);

  if (danger) return <CrisisScreen danger={danger} onClose={() => setDanger(null)} />;

  async function build() {
    setBusy(true);
    setError(null);
    try {
      const sessionId = await getSession();
      const out = await postJSON<S["CaseBuildOut"]>("/api/case/build", {
        sessionId,
        abuseCode: mem.abuseCode,
        evidence: mem.evidence,
        facts: summary.trim() || from || to ? { summary: summary.trim() || null, from: from || null, to: to || null } : null,
        ageBand: mem.ageBand,
      } satisfies S["CaseBuildIn"]);
      const d = dangerOf(out);
      if (d) return setDanger(d);
      setQuestions(out.questions ?? []);
      setFile(out.caseFile ?? null);
    } catch (e) {
      if (e instanceof ApiRefusal && e.code === "session_unknown") resetSession();
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  const asks = (id: S["CaseQuestion"]["id"]) => questions.some((q) => q.id === id);

  return (
    <Page
      title={bi("আপনার কেস ফাইল", "Your case file")}
      intro={bi("আমরা কিছু পাঠাই না, কিছু রাখি না। সব কপি বা ডাউনলোড আপনি নিজে করবেন, যখন চাইবেন।", "We send nothing and keep nothing. You copy or download everything yourself, when you choose.")}
    >
      {!file && (
        <div className={card}>
          {questions.map((q) => (
            <p key={q.id} className="mb-2 rounded-xl bg-sun/25 p-3 text-[16px] font-semibold text-heading">{tx(q.text, lang)}</p>
          ))}
          {(asks("abuseCode") || !mem.abuseCode) && cards.length > 0 && (
            <label className="block text-[15px] text-muted">
              {t(bi("কী ধরনের ঘটনা", "What kind of abuse"))}
              <select className={field} value={mem.abuseCode ?? ""} onChange={(e) => setMemory({ abuseCode: (e.target.value || null) as AbuseCode | null })}>
                <option value="">{t(bi("বেছে নিন", "Choose"))}</option>
                {cards.map((c) => <option key={c.code} value={c.code}>{tx(c.name, lang)}</option>)}
              </select>
            </label>
          )}
          <label className="mt-3 block text-[15px] text-muted">
            {t(bi("সংক্ষেপে কী হয়েছে (ঐচ্ছিক)", "What happened, in short (optional)"))}
            <textarea className={`${field} min-h-28`} value={summary} onChange={(e) => setSummary(e.target.value)} autoComplete="off" />
          </label>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <label className="text-[15px] text-muted">{t(bi("কবে থেকে", "From"))}<input type="date" className={field} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
            <label className="text-[15px] text-muted">{t(bi("কবে পর্যন্ত", "To"))}<input type="date" className={field} value={to} onChange={(e) => setTo(e.target.value)} /></label>
          </div>
          <p className="mt-3 text-[14.5px] text-muted">
            {t(bi(`প্রমাণের তালিকা থেকে ${digits(mem.evidence.length, "bn")}টি আইটেম যোগ হবে।`, `${mem.evidence.length} item(s) from your evidence log will be included.`))}
          </p>
          <button type="button" className={`${btn} mt-4`} disabled={busy} onClick={build}>
            {t(questions.length ? bi("উত্তর দিয়ে আবার চেষ্টা করুন", "Answer and try again") : bi("কেস ফাইল তৈরি করুন", "Build my case file"))}
          </button>
        </div>
      )}
      {busy && <Busy>{t(bi("আপনার কেস ফাইল সাজানো হচ্ছে…", "Putting your case file together…"))}</Busy>}
      {error ? <Refusal error={error} /> : null}
      {file && <CaseFileView file={file} />}
      {file && (
        <button type="button" className={`${btn} mt-4`} disabled={busy} onClick={build}>
          {t(bi("নতুন প্রমাণসহ আবার তৈরি করুন", "Build again with my latest evidence"))}
        </button>
      )}
    </Page>
  );
}

function CaseFileView({ file }: { file: S["CaseFile"] }) {
  const lang = useLang();
  const t = useT();
  const h2 = "text-[18px] font-bold text-heading";
  return (
    <>
      <div className={card}>
        <p className="text-[16px] leading-relaxed">{tx(file.summary, lang)}</p>
      </div>

      {file.timeline.length > 0 && (
        <div className={card}>
          <h2 className={h2}>{t(bi("সময়রেখা", "Timeline"))}</h2>
          <ol className="mt-2 space-y-2 text-[15.5px]">
            {file.timeline.map((x, i) => (
              <li key={i}><span className="font-semibold">{x.when}</span> — {tx(x.what, lang)}</li>
            ))}
          </ol>
        </div>
      )}

      {(file.links.length > 0 || file.platforms.length > 0) && (
        <div className={card}>
          <h2 className={h2}>{t(bi("প্ল্যাটফর্ম ও লিংক", "Platforms and links"))}</h2>
          {file.platforms.length > 0 && <p className="mt-1 text-[15px]">{file.platforms.join(", ")}</p>}
          <ul className="mt-1 space-y-1 break-all text-[14.5px] text-muted">
            {file.links.map((l, i) => <li key={i}>{l}</li>)}
          </ul>
        </div>
      )}

      {file.evidence && file.evidence.rows.length > 0 && (
        <div className={card}>
          <h2 className={h2}>{t(bi("প্রমাণ", "Evidence"))}</h2>
          <ol className="mt-2 space-y-1 text-[14.5px]">
            {file.evidence.rows.map((r) => <li key={r.n}>{r.n}. {r.kind} · {r.platform} · {r.capturedAt} · <span className="font-mono">{r.sha256.slice(0, 12)}…</span></li>)}
          </ol>
        </div>
      )}

      <div className={card}>
        <h2 className={h2}>{t(bi("অভিযোগের খসড়া", "Complaint drafts"))}</h2>
        {([["pcsw", bi("পিসিএসডব্লিউ (PCSW)-এর জন্য", "For PCSW")], ["police", bi("সিআইডি / পুলিশের জন্য", "For CID / police")]] as const).map(([k, label]) => (
          <div key={k} className="mt-3">
            <h3 className="text-[16px] font-semibold text-heading">{t(label)}</h3>
            <pre className="mt-1 max-h-64 overflow-auto whitespace-pre-wrap rounded-xl bg-cream p-3 font-sans text-[15px] leading-relaxed">{tx(file.complaintDrafts[k], lang)}</pre>
            <div className="mt-2"><CopyButton text={tx(file.complaintDrafts[k], lang)} label={bi("খসড়া কপি করুন", "Copy draft")} /></div>
          </div>
        ))}
      </div>

      {file.reportPack.length > 0 && (
        <div className={card}>
          <h2 className={h2}>{t(bi("প্ল্যাটফর্মে রিপোর্ট", "Report to the platform"))}</h2>
          {file.reportPack.map((p) => (
            <div key={p.platform} className="mt-3 border-t border-line pt-3">
              <h3 className="text-[16px] font-semibold text-heading">{p.platform}</h3>
              <p className="mt-1 text-[15px]">{tx(p.how, lang)}</p>
              <p className="mt-1">
                {p.formUrl ? <SourceLink url={p.formUrl} label={t(bi("রিপোর্ট ফর্ম", "Report form"))} /> : <span className="text-[14px] text-muted">{t(bi("অ্যাপের ভেতর থেকে রিপোর্ট করুন", "Report from inside the app"))}</span>}
              </p>
              <p className="mt-1"><SourceLink url={p.sourceUrl} label={t(bi("প্ল্যাটফর্মের সাহায্য পাতা", "Platform help page"))} checkedOn={p.checkedOn} /></p>
              <div className="mt-2"><CopyButton text={tx(p.reportText, lang)} label={bi("রিপোর্টের লেখা কপি করুন", "Copy report text")} /></div>
            </div>
          ))}
        </div>
      )}

      {file.actionsDone.length > 0 && (
        <div className={card}>
          <h2 className={h2}>{t(bi("যা করা হয়েছে", "Already done"))}</h2>
          <ul className="mt-2 list-disc pl-5 text-[15px]">{file.actionsDone.map((a, i) => <li key={i}>{tx(a, lang)}</li>)}</ul>
        </div>
      )}

      <p className="mt-4 rounded-2xl bg-mint p-3 text-[14.5px] leading-relaxed text-heading">{tx(file.legalNote, lang)}</p>
    </>
  );
}
