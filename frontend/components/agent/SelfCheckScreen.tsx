"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { dangerOf, getJSON, postJSON, type Danger, type S } from "@/lib/api/client";
import { useMemory } from "@/lib/api/memory";
import { bi, btn, btnGhost, Busy, card, CrisisScreen, Page, Refusal, tx, useLang, useT } from "./ui";
import { digits } from "@/lib/i18n/digits";

type Id = S["SelfAnswer"]["id"];

export function SelfCheckScreen() {
  const lang = useLang();
  const t = useT();
  const { ageBand } = useMemory();
  const [qs, setQs] = useState<S["SelfQuestion"][] | null>(null);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [safe, setSafe] = useState<boolean | null>(null);
  const [out, setOut] = useState<S["SelfCheckOut"] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [danger, setDanger] = useState<Danger | null>(null);

  useEffect(() => {
    getJSON<S["SelfQuestion"][]>("/api/selfcheck").then(setQs, setError);
  }, []);

  if (danger) return <CrisisScreen danger={danger} onClose={() => setDanger(null)} />;

  async function submit(inDanger: boolean) {
    setBusy(true);
    setError(null);
    try {
      const res = await postJSON<S["SelfCheckOut"]>("/api/selfcheck", {
        answers: inDanger ? [] : Object.entries(answers).map(([id, yes]) => ({ id: id as Id, yes })),
        inDanger,
        ageBand,
      } satisfies S["SelfCheckIn"]);
      const d = dangerOf(res); // checked first: with inDanger the API may send ONLY {danger}
      if (d) return setDanger(d);
      setOut(res);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  const yesNo = "flex min-h-11 flex-1 items-center justify-center rounded-full border-2 px-4 text-[16px] font-semibold";

  return (
    <Page title={bi("নিজেকে একটু যাচাই করুন", "A quick self-check")} intro={bi("এটা কোনো রোগ নির্ণয় নয়। শুধু বুঝতে সাহায্য করে কী ঘটছে।", "This is not a diagnosis. It only helps you make sense of what is happening.")}>
      <div className={card}>
        <p className="text-[17px] font-bold text-heading">{t(bi("আপনি কি এই মুহূর্তে বিপদে আছেন?", "Are you in danger right now?"))}</p>
        <div className="mt-3 flex gap-2">
          <button type="button" aria-pressed={safe === false} disabled={busy} onClick={() => { setSafe(false); void submit(true); }} className={`${yesNo} border-danger text-danger`}>
            {t(bi("হ্যাঁ", "Yes"))}
          </button>
          <button type="button" aria-pressed={safe === true} disabled={busy} onClick={() => setSafe(true)} className={`${yesNo} ${safe ? "border-teal bg-teal text-white" : "border-line bg-white text-heading"}`}>
            {t(bi("না", "No"))}
          </button>
        </div>
      </div>

      {safe && !out && (
        <>
          {!qs && !error && <Busy>{t(bi("প্রশ্নগুলো আনছি…", "Loading the questions…"))}</Busy>}
          {qs && (
            <ol className="mt-4 space-y-3">
              {qs.map((q, i) => (
                <li key={q.id} className="rounded-2xl border border-line bg-white p-3">
                  <p className="text-[16px] text-ink">{digits(i + 1, lang)}. {tx(q.text, lang)}</p>
                  <div className="mt-2 flex gap-2">
                    {[true, false].map((v) => (
                      <button key={String(v)} type="button" aria-pressed={answers[q.id] === v} onClick={() => setAnswers((a) => ({ ...a, [q.id]: v }))} className={`${yesNo} ${answers[q.id] === v ? "border-teal bg-teal text-white" : "border-line bg-white text-heading"}`}>
                        {v ? t(bi("হ্যাঁ", "Yes")) : t(bi("না", "No"))}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          )}
          {qs && (
            <button type="button" className={`${btn} mt-4`} disabled={busy} onClick={() => submit(false)}>
              {t(bi("দেখুন", "See the result"))}
            </button>
          )}
        </>
      )}
      {busy && <Busy>{t(bi("আপনার উত্তর দেখছি…", "Looking at your answers…"))}</Busy>}
      {error ? <Refusal error={error} /> : null}

      {out && (
        <div className={card}>
          <p className="text-[16.5px] leading-relaxed">{tx(out.message, lang)}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/" className={btn}>{t(bi("নিজের ভাষায় বলুন কী হয়েছে", "Tell us what happened"))}</Link>
            <button type="button" className={btnGhost} onClick={() => { setOut(null); setAnswers({}); setSafe(null); }}>{t(bi("আবার করুন", "Start again"))}</button>
          </div>
        </div>
      )}
    </Page>
  );
}
