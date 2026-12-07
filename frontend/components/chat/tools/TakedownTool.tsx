"use client";

import { ExternalLink } from "lucide-react";
import { tx, useLang } from "@/components/resources/shared";
import { publishable } from "@/lib/chat/plan";
import { ResourceMini, useChatData } from "../data";
import type { ToolProps } from "./types";

/**
 * Takedown guide. Routing by age is strict: StopNCII for adults, Take It Down for images taken
 * under 18 — never both. If the age isn't known, we ask first (the visitor may still skip).
 */
export default function TakedownTool({ age, onAge }: ToolProps) {
  const lang = useLang();
  const { byId, platforms } = useChatData();
  const route = age === "under18" ? byId("takeitdown") : age === "adult" ? byId("stopncii") : undefined;
  const generic = byId("guide-removal");
  const live = platforms.filter((p) => publishable(p as never));

  return (
    <div className="space-y-4">
      {!age && (
        <div className="rounded-2xl border border-line bg-white p-4">
          <p className="text-[14.5px] font-semibold text-heading">
            {lang === "bn" ? "যে ছবি বা ভিডিও নিয়ে চিন্তা, সেটি তোলার সময় সংশ্লিষ্ট ব্যক্তির বয়স কি ১৮-এর কম ছিল?" : "When the image or video was taken, was the person in it under 18?"}
          </p>
          <p className="mt-1 text-[13px] text-muted">{lang === "bn" ? "এতে সঠিক সেবা দেখাতে পারব। উত্তর শুধু এই সেশনে থাকে।" : "This lets me show the right service. The answer stays only in this session."}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => onAge("under18")} className="min-h-12 rounded-full bg-teal px-4 text-[14px] font-bold text-white">
              {lang === "bn" ? "হ্যাঁ, ১৮-এর কম" : "Yes, under 18"}
            </button>
            <button type="button" onClick={() => onAge("adult")} className="min-h-12 rounded-full bg-teal px-4 text-[14px] font-bold text-white">
              {lang === "bn" ? "না, ১৮ বা বেশি" : "No, 18 or older"}
            </button>
          </div>
        </div>
      )}
      {route ? (
        <div>
          <ResourceMini r={route} tone="bg-mint" />
          {route.steps && (
            <ol className="mt-2 space-y-1.5">
              {route.steps.map((s, i) => (
                <li key={s.en} className="flex gap-2 rounded-xl bg-white p-2.5 text-[13.5px] text-ink">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-teal text-[12px] font-bold text-white">{(i + 1).toLocaleString(lang === "bn" ? "bn-BD" : "en")}</span>
                  {tx(s, lang)}
                </li>
              ))}
            </ol>
          )}
        </div>
      ) : (
        generic && <ResourceMini r={generic} />
      )}
      <p className="rounded-2xl bg-sun/40 px-3 py-2 text-[13px] text-teal-dark">
        {lang === "bn" ? "রিপোর্ট বা অনুরোধ করলেই কনটেন্ট সরানো হবে — এমন নিশ্চয়তা নেই। আগে প্রমাণ রেখে দিন।" : "Reporting or requesting removal doesn't guarantee it. Keep evidence first."}
      </p>
      {live.length > 0 && (
        <div>
          <h3 className="text-[15px] font-bold text-heading">{lang === "bn" ? "প্ল্যাটফর্মের অফিসিয়াল সহায়তা পাতা" : "Official platform help pages"}</h3>
          <ul className="mt-2 grid grid-cols-2 gap-2">
            {live.map((p) => (
              <li key={p.id}>
                <a href={p.source!.url} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-between gap-1 rounded-2xl border border-line bg-white px-3 text-[13.5px] font-semibold text-teal hover:bg-sage">
                  {tx(p.name, lang)}
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
