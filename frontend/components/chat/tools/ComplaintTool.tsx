"use client";

import { ComplaintDraft } from "@/components/legal/ComplaintDraft";
import { useLang } from "@/components/resources/shared";
import { ResourceMini, useChatData } from "../data";

/** Complaint draft — written and kept on this device; filing is always the visitor's own decision. */
export default function ComplaintTool() {
  const lang = useLang();
  const { byId } = useChatData();
  const guide = byId("guide-pcsw");
  const aid = byId("nlaso");
  return (
    <div className="space-y-4">
      <p className="rounded-2xl bg-sun/40 px-3 py-2 text-[13.5px] text-teal-dark">
        {lang === "bn" ? "অভিযোগ করবেন কি না — সিদ্ধান্ত আপনার। চাইলে আগে বিনামূল্যে আইনি পরামর্শ নিন। খসড়াটি এই ডিভাইসেই থাকে।" : "Whether to complain is your decision. You can get free legal advice first. The draft stays on this device."}
      </p>
      {aid && <ResourceMini r={aid} />}
      <ComplaintDraft />
      {guide && <ResourceMini r={guide} />}
    </div>
  );
}
