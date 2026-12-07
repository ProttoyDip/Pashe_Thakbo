"use client";

import { Ear, LockKeyhole, MessageSquareOff, MessageSquareText, Stethoscope } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { helperGuidance, type HelperTab } from "@/components/resources/HelpersCenter";
import { tx, useLang } from "@/components/resources/shared";
import { routes } from "@/lib/routes";
import { ResourceMini, useChatData } from "../data";

function Block({ Icon, title, children, tone }: { Icon: typeof Ear; title: string; children: ReactNode; tone: string }) {
  return (
    <div className={`rounded-2xl p-3 ${tone}`}>
      <p className="flex items-center gap-1.5 text-[13.5px] font-bold text-teal-dark">
        <Icon className="size-4" aria-hidden="true" />
        {title}
      </p>
      <div className="mt-1 text-[13.5px] leading-relaxed text-ink">{children}</div>
    </div>
  );
}

/** Family coach (LIVES-based): what to say, what not to say. Pashe Thakbo's own guidance. */
export default function FamilyTool() {
  const lang = useLang();
  const { byId } = useChatData();
  const [tab, setTab] = useState<HelperTab>("family");
  const c = helperGuidance[tab];
  const line = byId("helpline109");
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5" role="tablist">
        {(Object.keys(helperGuidance) as HelperTab[]).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`min-h-11 rounded-full px-3.5 text-[13px] font-semibold ${tab === t ? "bg-teal text-white" : "border border-line bg-white text-teal"}`}>
            {tx(helperGuidance[t].label, lang)}
          </button>
        ))}
      </div>
      <Block Icon={MessageSquareText} title={lang === "bn" ? "যা বলতে পারেন" : "What you can say"} tone="bg-mint">
        {c.say.map((s) => <p key={s.en}>{tx(s, lang)}</p>)}
      </Block>
      <Block Icon={MessageSquareOff} title={lang === "bn" ? "যা বলবেন না" : "What not to say"} tone="bg-peach">
        {c.avoid.map((s) => <p key={s.en}>{tx(s, lang)}</p>)}
      </Block>
      <Block Icon={Ear} title={lang === "bn" ? "কীভাবে শুনবেন" : "How to listen"} tone="bg-white">{tx(c.listen, lang)}</Block>
      <Block Icon={LockKeyhole} title={lang === "bn" ? "গোপনীয়তা রক্ষা" : "Protect privacy"} tone="bg-white">{tx(c.privacy, lang)}</Block>
      <Block Icon={Stethoscope} title={lang === "bn" ? "কখন বিশেষজ্ঞ সহায়তা" : "When to seek expert help"} tone="bg-sun/40">{tx(c.refer, lang)}</Block>
      {line && <ResourceMini r={line} />}
      <Link href={`${routes.resources}#helpers`} className="inline-flex min-h-11 items-center text-[13.5px] font-semibold text-teal underline-offset-2 hover:underline">
        {lang === "bn" ? "আরও পরামর্শ — রিসোর্স পাতায়" : "More guidance — on the Resources page"}
      </Link>
    </div>
  );
}
