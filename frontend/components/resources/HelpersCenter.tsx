"use client";

import { Ear, HeartHandshake, LockKeyhole, MessageCircleHeart, MessageSquareOff, MessageSquareText, Siren, Stethoscope } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { motion } from "@/lib/reveal";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { Bi } from "@/lib/legal/types";
import { routes } from "@/lib/routes";
import { ui } from "@/lib/resources/ui";
import { BondhuFigure } from "./ResHero";
import { SceneBanner } from "./Scenes";
import { SectionTitle, tx, useLang } from "./shared";

const b = (bn: string, en: string): Bi => ({ bn, en });
export type HelperTab = "family" | "friends" | "teachers";
type Tab = HelperTab;

/** Pashe Thakbo's own supportive guidance (not legal or medical claims). */
export const helperGuidance: Record<Tab, { label: Bi; say: Bi[]; avoid: Bi[]; listen: Bi; privacy: Bi; refer: Bi }> = {
  family: {
    label: b("পরিবারের জন্য", "For families"),
    say: [b("“তুমি বলেছ বলে আমি খুশি।”", "“I'm glad you told me.”"), b("“এটা তোমার দোষ নয়।”", "“This is not your fault.”")],
    avoid: [b("“তুমি কেন ছবি পাঠিয়েছিলে?”", "“Why did you send that photo?”"), b("“ফোন দাও, আমি দেখছি।”", "“Give me your phone, I'll handle it.”")],
    listen: b("কথার মাঝে থামাবেন না; চুপ থাকাও ঠিক আছে।", "Don't interrupt; silence is fine too."),
    privacy: b("অনুমতি ছাড়া আত্মীয়দের জানাবেন না।", "Don't tell relatives without their permission."),
    refer: b("ভয়, ঘুমের সমস্যা বা হতাশা বাড়লে বিশেষজ্ঞ সহায়তা নিন।", "If fear, sleeplessness or hopelessness grow, seek professional help."),
  },
  friends: {
    label: b("বন্ধুদের জন্য", "For friends"),
    say: [b("“আমি তোমার পাশে আছি।”", "“I'm here for you.”"), b("“তুমি কী চাও, সেটাই আগে।”", "“What you want comes first.”")],
    avoid: [b("“এত বড় ব্যাপার না।”", "“It's not a big deal.”"), b("পোস্টটি আরও শেয়ার করা — প্রমাণ হিসেবেও না।", "Sharing the post further — even as proof.")],
    listen: b("সমাধান দেওয়ার আগে জিজ্ঞেস করুন — শুধু শুনব, নাকি সাহায্য করব?", "Before solving, ask — should I just listen, or help?"),
    privacy: b("গ্রুপ চ্যাটে বা অন্য বন্ধুদের সঙ্গে আলোচনা করবেন না।", "Don't discuss it in group chats or with other friends."),
    refer: b("পরিস্থিতি বাড়তে থাকলে বিশ্বস্ত বড় কাউকে বা হেল্পলাইনে জানাতে উৎসাহ দিন।", "If things escalate, encourage telling a trusted adult or a helpline."),
  },
  teachers: {
    label: b("শিক্ষক ও সহায়তাকারীদের জন্য", "For teachers and helpers"),
    say: [b("“তুমি নিরাপদ জায়গায় কথা বলছ।”", "“You're speaking in a safe place.”"), b("“আমরা একসাথে পরের পদক্ষেপ ঠিক করব।”", "“We'll decide the next step together.”")],
    avoid: [b("সবার সামনে ঘটনা নিয়ে প্রশ্ন করা।", "Asking about it in front of others."), b("শিক্ষার্থীর ছবি বা ভিডিও নিজে খুঁজে দেখা।", "Searching for the student's images yourself.")],
    listen: b("শান্ত, আলাদা জায়গায় কথা বলুন; যা বলছে তা বিশ্বাস করুন।", "Talk somewhere calm and private; believe what they share."),
    privacy: b("শুধু যাদের জানা প্রয়োজন, তাদেরই জানান।", "Share only with those who need to know."),
    refer: b("১৮ বছরের কম হলে শিশু সুরক্ষা সেবার সঙ্গে যোগাযোগের পথ দেখান।", "If under 18, guide them to child-protection services."),
  },
};

const tabs: Tab[] = ["family", "friends", "teachers"];

function Card({ Icon, title, children, tone }: { Icon: typeof Ear; title: string; children: ReactNode; tone: string }) {
  return (
    <div className={`rounded-2xl border border-line p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift ${tone}`}>
      <h4 className="flex items-center gap-2 text-[14.5px] font-bold text-heading">
        <Icon className="size-4.5 text-teal" aria-hidden="true" />
        {title}
      </h4>
      <div className="mt-1.5 text-[14px] leading-relaxed text-ink">{children}</div>
    </div>
  );
}


export function HelpersCenter() {
  const lang = useLang();
  const [tab, setTab] = useState<Tab>("family");
  const c = helperGuidance[tab];

  return (
    <section id="helpers" aria-labelledby="helpers-title" className="scroll-mt-32 pt-16">
      <SectionTitle id="helpers-title" title={tx(ui.helpers.title, lang)} sub={tx(ui.helpers.sub, lang)} />
      <SceneBanner kind="helpers" />
      <div role="tablist" aria-labelledby="helpers-title" className="mt-5 inline-flex max-w-full flex-wrap gap-1 rounded-2xl bg-sage p-1">
        {tabs.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`relative min-h-11 rounded-xl px-4 text-[14px] font-semibold transition-colors ${tab === t ? "text-white" : "text-teal hover:text-teal-dark"}`}>
            {tab === t && <motion.span layoutId="helper-tab" className="absolute inset-0 rounded-xl bg-teal shadow-soft" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
            <span className="relative">{tx(helperGuidance[t].label, lang)}</span>
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <AnimatePresence mode="wait">
          <motion.div key={tab} role="tabpanel" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }} className="grid gap-3 sm:grid-cols-2">
            <Card Icon={MessageSquareText} title={tx(ui.helpers.say, lang)} tone="bg-mint">
              <ul className="space-y-1">{c.say.map((s) => <li key={s.en}>{tx(s, lang)}</li>)}</ul>
            </Card>
            <Card Icon={MessageSquareOff} title={tx(ui.helpers.avoid, lang)} tone="bg-peach">
              <ul className="space-y-1">{c.avoid.map((s) => <li key={s.en}>{tx(s, lang)}</li>)}</ul>
            </Card>
            <Card Icon={Ear} title={tx(ui.helpers.listen, lang)} tone="bg-white">{tx(c.listen, lang)}</Card>
            <Card Icon={LockKeyhole} title={tx(ui.helpers.privacy, lang)} tone="bg-white">{tx(c.privacy, lang)}</Card>
            <Card Icon={Stethoscope} title={tx(ui.helpers.refer, lang)} tone="bg-sun/40">{tx(c.refer, lang)}</Card>
            <Card Icon={Siren} title={tx(ui.helpers.danger, lang)} tone="bg-white">
              <Link href={routes.emergency} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-danger px-4 text-[14px] font-bold text-white hover:opacity-90">
                <Siren className="size-4" aria-hidden="true" />
                {lang === "bn" ? "জরুরি সহায়তা" : "Emergency help"}
              </Link>
            </Card>
          </motion.div>
        </AnimatePresence>

        {/* role-play preview */}
        <div className="relative overflow-hidden rounded-[28px] bg-linear-to-br from-teal to-teal-dark p-5 text-white shadow-lift">
          <BondhuFigure className="absolute -bottom-6 -right-4 w-32 opacity-90 animate-float-slow" />
          <p className="flex items-center gap-2 text-[13px] font-semibold text-sun">
            <HeartHandshake className="size-4" aria-hidden="true" />
            {tx(ui.helpers.preview, lang)}
          </p>
          <div className="relative mt-4 space-y-2.5 pr-16">
            {[
              { me: false, t: b("আমার মেয়ে খুব চুপচাপ হয়ে গেছে… কীভাবে শুরু করব?", "My daughter has gone very quiet… how do I start?") },
              { me: true, t: b("শান্ত সময়ে বলুন: “তুমি যখন চাও, আমি শুনতে আছি।” চাপ দেবেন না।", "At a calm moment, say: “Whenever you want, I'm here to listen.” Don't press.") },
              { me: false, t: b("সে যদি রেগে যায়?", "What if she gets angry?") },
            ].map((m, i) => (
              <motion.p
                key={i}
                initial={{ opacity: 0, y: 10, scale: 0.96 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 + i * 0.35 }}
                className={`w-fit max-w-[90%] rounded-2xl px-3.5 py-2 text-[13.5px] leading-snug ${m.me ? "rounded-bl-md bg-white text-teal-dark" : "ml-auto rounded-br-md bg-white/15"}`}
              >
                {tx(m.t, lang)}
              </motion.p>
            ))}
          </div>
          <Link href={routes.assistant} className="relative mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-sun px-5 text-[14.5px] font-bold text-teal-dark transition hover:-translate-y-0.5">
            <MessageCircleHeart className="size-4.5" aria-hidden="true" />
            {tx(ui.helpers.practice, lang)}
          </Link>
        </div>
      </div>
    </section>
  );
}
