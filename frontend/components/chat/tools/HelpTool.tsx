"use client";

import { useState } from "react";
import { tx, useLang } from "@/components/resources/shared";
import type { Bi } from "@/lib/chat/types";
import { ResourceMini, useChatData } from "../data";
import type { ToolProps } from "./types";

const needs: { id: string; label: Bi; ids: string[] }[] = [
  { id: "talk", label: { bn: "কারও সাথে কথা", en: "Someone to talk to" }, ids: ["care-counselling", "helpline109"] },
  { id: "legal", label: { bn: "আইনি সহায়তা", en: "Legal help" }, ids: ["nlaso", "blast", "ask"] },
  { id: "report", label: { bn: "পুলিশ ও রিপোর্ট", en: "Police & reporting" }, ids: ["pcsw", "guide-pcsw", "cirt"] },
  { id: "urgent", label: { bn: "জরুরি", en: "Urgent" }, ids: ["emergency-999", "helpline109"] },
  { id: "child", label: { bn: "শিশু ও কিশোর", en: "Children & teens" }, ids: ["childprot", "takeitdown"] },
];

/** Help finder: verified services by need. Numbers come only from the library. */
export default function HelpTool({ age }: ToolProps) {
  const lang = useLang();
  const { byId } = useChatData();
  const [need, setNeed] = useState(age === "under18" ? "child" : "talk");
  const list = (needs.find((n) => n.id === need)?.ids ?? []).map(byId).filter((r): r is NonNullable<typeof r> => !!r && !(r.adultsOnly && age === "under18"));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={lang === "bn" ? "কী ধরনের সহায়তা" : "Kind of help"}>
        {needs.map((n) => (
          <button key={n.id} type="button" role="radio" aria-checked={need === n.id} onClick={() => setNeed(n.id)} className={`min-h-11 rounded-full px-3.5 text-[13.5px] font-semibold transition ${need === n.id ? "bg-teal text-white" : "border border-line bg-white text-teal hover:bg-sage"}`}>
            {tx(n.label, lang)}
          </button>
        ))}
      </div>
      <div className="grid gap-2">
        {list.length ? list.map((r) => <ResourceMini key={r.id} r={r} />) : <p className="text-[13.5px] text-muted">{lang === "bn" ? "এই মুহূর্তে যাচাই করা সেবা দেখানোর নেই।" : "No checked services to show right now."}</p>}
      </div>
    </div>
  );
}
