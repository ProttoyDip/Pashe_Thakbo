"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { SourceChips } from "@/components/legal/shared";
import { ActionLink } from "@/components/resources/Overview";
import { tx, useLang } from "@/components/resources/shared";
import { publishable } from "@/lib/chat/plan";
import type { Platform, Resource } from "@/lib/resources/types";

type ChatData = { resources: Resource[]; platforms: Platform[]; byId: (id: string) => Resource | undefined; checkedOn: string };
const Ctx = createContext<ChatData | null>(null);

/** Verified library, read on the server and handed to the chat. Only publishable items are used. */
export function ChatDataProvider({ resources, platforms, checkedOn, children }: { resources: Resource[]; platforms: Platform[]; checkedOn: string; children: ReactNode }) {
  const value = useMemo(() => {
    const pub = resources.filter(publishable);
    const map = new Map(pub.map((r) => [r.id, r]));
    return { resources: pub, platforms, byId: (id: string) => map.get(id), checkedOn };
  }, [resources, platforms, checkedOn]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useChatData(): ChatData {
  const v = useContext(Ctx);
  if (!v) throw new Error("ChatDataProvider missing");
  return v;
}

/** Compact verified-resource card: name, one line, action, source + last checked. */
export function ResourceMini({ r, tone = "bg-white" }: { r: Resource; tone?: string }) {
  const lang = useLang();
  return (
    <div className={`rounded-2xl border border-line p-3 ${tone}`}>
      <p className="text-[14.5px] font-bold leading-snug text-heading">{tx(r.title, lang)}</p>
      <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-ink/80">{tx(r.summary, lang)}</p>
      {r.hours && <p className="mt-1 text-[12.5px] text-muted">{tx(r.hours, lang)}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-2 [&_a]:min-h-11 [&_a]:text-[13.5px]">
        <ActionLink r={r} />
      </div>
      <SourceChips item={r} compact />
    </div>
  );
}
