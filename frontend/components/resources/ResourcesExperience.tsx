"use client";

import dynamic from "next/dynamic";
import { AnimatePresence } from "motion/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { emergencyContacts } from "@/lib/emergency";
import { isListed, isPublishable } from "@/lib/legal/types";
import { matches } from "@/lib/resources/search";
import { categoryIds, type Audience, type CategoryId, type Resource, type ResourceLibrary } from "@/lib/resources/types";
import { ui } from "@/lib/resources/ui";
import { Checklists } from "./Checklists";
import { Guides } from "./Guides";
import { HelpersCenter } from "./HelpersCenter";
import { CategoryExplorer, Featured, Pathways } from "./Overview";
import { PlatformCenter } from "./PlatformCenter";
import { PocketCard, type CardLine } from "./PocketCard";
import { ResHero } from "./ResHero";
import { Results } from "./Results";
import { SideRail } from "./SideRail";
import { SelfCare } from "./SelfCare";

const DetailDrawer = dynamic(() => import("./DetailDrawer"), { ssr: false });

const featuredFor: Record<Audience | "none", string[]> = {
  none: ["emergency-999", "pcsw", "nlaso", "stopncii"],
  self: ["emergency-999", "pcsw", "nlaso", "stopncii"],
  family: ["helpline109", "emergency-999", "nlaso", "stopncii"],
  minor: ["childprot", "emergency-999", "takeitdown", "helpline109"],
  helper: ["helpline109", "childprot", "nlaso", "takeitdown"],
};

/**
 * Resources page. All state (search text, filters, pathway, saved guides, ticks) lives in memory
 * only: nothing is written to storage, cookies, the URL or analytics.
 */
export function ResourcesExperience({ library }: { library: ResourceLibrary }) {
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [cat, setCat] = useState<CategoryId | null>(null);
  const [audience, setAudience] = useState<Audience | null>(null);
  const [open, setOpen] = useState<{ id: string; print?: boolean } | null>(null);
  const [saved, setSaved] = useState<string[]>([]);

  const listed = useMemo(() => library.resources.filter(isListed), [library.resources]);
  const pub = useMemo(() => listed.filter(isPublishable), [listed]);
  const heroStats = useMemo(
    () => ({
      services: pub.filter((r) => r.kind !== "guide").length,
      guides: pub.filter((r) => r.kind === "guide").length,
      platforms: library.platforms.filter(isPublishable).length,
    }),
    [pub, library.platforms],
  );
  const byId = useCallback((id: string) => listed.find((r) => r.id === id), [listed]);

  const counts = useMemo(() => {
    const c = {} as Record<CategoryId, number>;
    for (const id of categoryIds) c[id] = pub.filter((r) => r.cats.includes(id)).length;
    return c;
  }, [pub]);

  const results = useMemo(() => {
    const searching = query.trim().length > 0 || cat !== null;
    return listed
      .filter((r) => searching || r.kind !== "guide")
      .filter((r) => !(audience === "minor" && r.adultsOnly))
      .filter((r) => !cat || r.cats.includes(cat))
      .filter((r) => matches(r, query))
      .sort((a, b) => {
        const rel = (r: Resource) => (audience && r.audience?.includes(audience) ? 0 : 1);
        const ok = (r: Resource) => (isPublishable(r) ? 0 : 1);
        return ok(a) - ok(b) || rel(a) - rel(b);
      });
  }, [listed, query, cat, audience]);

  const featured = useMemo(
    () => featuredFor[audience ?? "none"].map(byId).filter((r): r is Resource => !!r && isPublishable(r)),
    [audience, byId],
  );
  const guides = useMemo(
    () => pub.filter((r) => r.kind === "guide").sort((a, b) => (audience && b.audience?.includes(audience) ? 1 : 0) - (audience && a.audience?.includes(audience) ? 1 : 0)),
    [pub, audience],
  );

  // phone numbers only from the verified library or the central emergency list
  const phoneOf = (id: string) => {
    const r = byId(id);
    return r && isPublishable(r) && r.phone ? r.phone : null;
  };
  const p999 = emergencyContacts.find((c) => c.id === "999")?.display ?? null;
  const mk = (label: CardLine["label"], phone: string | null): CardLine[] => (phone ? [{ label, phone }] : []);
  const cardLines = [...mk(ui.pocket.n999, p999), ...mk(ui.pocket.n109, phoneOf("helpline109")), ...mk(ui.pocket.n1098, phoneOf("childprot")), ...mk(ui.pocket.nLegal, phoneOf("nlaso"))];
  const discreetLines = [...mk(ui.pocket.dEmergency, p999), ...mk(ui.pocket.dLine, phoneOf("helpline109")), ...mk(ui.pocket.dInfo, phoneOf("nlaso"))];
  const kpr = phoneOf("care-counselling");
  const talk: CardLine | null = kpr ? { label: { bn: "কান পেতে রই", en: "Kaan Pete Roi" }, phone: kpr } : null;

  const commit = () => {
    const q = query.trim();
    if (q.length < 2) return;
    setRecent((r) => [q, ...r.filter((x) => x !== q)].slice(0, 5));
  };
  const pickCat = (c: CategoryId | null) => {
    setCat(c);
    if (c) document.getElementById("helplines")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const onOpen = useCallback((id: string, print?: boolean) => setOpen({ id, print }), []);

  // deep link from "copy link" (#res-<id>) — the hash never contains search text
  useEffect(() => {
    const m = window.location.hash.match(/^#res-([\w-]+)$/);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- open a shared resource once on arrival
    if (m && listed.some((r) => r.id === m[1])) setOpen({ id: m[1] });
  }, [listed]);

  const current = open ? byId(open.id) : undefined;

  return (
    <div className="pb-10">
      <ResHero checkedOn={library.checkedOn} stats={heroStats} />
      <div className="mx-auto max-w-384 px-4 sm:px-6 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 lg:px-10 xl:px-18">
        <SideRail lines={cardLines} />
        <div className="min-w-0 pt-4 lg:pt-0">
          <CategoryExplorer counts={counts} cat={cat} setCat={pickCat} />
          <Pathways audience={audience} setAudience={setAudience} />
          <Featured items={featured} onOpen={onOpen} />
          <Results
            items={results}
            query={query}
            filtered={!!query || !!cat || !!audience}
            onClear={() => { setQuery(""); setCat(null); setAudience(null); }}
            onOpen={onOpen}
            setQuery={setQuery}
            recent={recent}
            commit={commit}
          />
          <PlatformCenter platforms={library.platforms} audience={audience} onOpen={onOpen} />
          <Guides guides={guides} all={listed} collections={library.collections} saved={saved} toggleSave={(id) => setSaved((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))} onOpen={onOpen} />
          <HelpersCenter />
          <PocketCard lines={cardLines} discreetLines={discreetLines} legalPhone={phoneOf("nlaso") ?? undefined} />
          <Checklists all={listed} />
          <SelfCare talk={talk} />
        </div>
      </div>
      <AnimatePresence>
        {current && <DetailDrawer key={current.id} r={current} all={listed} autoPrint={open?.print} onClose={() => setOpen(null)} onOpen={(id) => setOpen({ id })} />}
      </AnimatePresence>
    </div>
  );
}
