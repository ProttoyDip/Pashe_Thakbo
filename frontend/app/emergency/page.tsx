import type { Metadata } from "next";
import { EmergencyView, type EmergencyData, type EmergencyLine } from "@/components/emergency/EmergencyView";
import { emergencyContacts } from "@/lib/emergency";
import { getLegalLibrary } from "@/lib/legal/library";
import { isPublishable } from "@/lib/legal/types";
import { getResourceLibrary } from "@/lib/resources/library";

// Neutral title on purpose (DESIGN.md §10).
export const metadata: Metadata = { title: "Pashe Thakbo" };

const label = {
  "999": { bn: "জাতীয় জরুরি সেবা", en: "National emergency service" },
  "109": { bn: "নারী ও শিশু নির্যাতন প্রতিরোধ হেল্পলাইন", en: "Violence against women and children helpline" },
  "1098": { bn: "চাইল্ড হেল্পলাইন", en: "Child helpline" },
  pcsw: { bn: "পুলিশ সাইবার সাপোর্ট ফর উইমেন", en: "Police Cyber Support for Women" },
} as const;

/**
 * Crisis screen (still). Numbers come from the central emergency list; descriptions and hours
 * only from the verified library. Everything renders on the server, so the call links work
 * without JavaScript.
 */
export default async function EmergencyPage() {
  const [legal, lib] = await Promise.all([getLegalLibrary(), getResourceLibrary()]);
  const svc = (id: string) => legal.services.find((s) => s.id === id && isPublishable(s));
  const res = (id: string) => lib.resources.find((r) => r.id === id && isPublishable(r));
  const contact = (id: (typeof emergencyContacts)[number]["id"]) => emergencyContacts.find((c) => c.id === id)!;

  const e999 = res("emergency-999");
  const line = (id: "109" | "1098" | "pcsw", svcId: string): EmergencyLine => {
    const c = contact(id);
    const s = svc(svcId);
    return { id, tel: c.tel, display: c.display, label: label[id], desc: s?.provides ?? null, hours: s?.hours ?? null };
  };
  const kpr = res("care-counselling");

  const others: EmergencyLine[] = [line("109", "helpline109"), line("1098", "childprot")];
  if (kpr?.phone) others.push({ id: "kpr", tel: kpr.phone.replace(/[^\d+]/g, ""), display: kpr.phone, label: { bn: "কান পেতে রই — মানসিক সহায়তা", en: "Kaan Pete Roi — emotional support" }, desc: kpr.summary, hours: kpr.hours ?? null });
  others.push(line("pcsw", "pcsw"));

  const pcsw = svc("pcsw");
  const dates = [e999?.checkedOn, ...["helpline109", "childprot", "pcsw"].map((id) => svc(id)?.checkedOn), kpr?.checkedOn].filter(Boolean).sort() as string[];

  const data: EmergencyData = {
    primary: { id: "999", tel: contact("999").tel, display: contact("999").display, label: label["999"], desc: e999?.summary ?? null },
    others,
    // existing, sourced guidance only (the 999 entry's steps and safety note)
    steps: [...(e999?.safety ?? []), ...(e999?.steps ?? [])],
    noTalk: pcsw && (pcsw.email || pcsw.website) ? { email: pcsw.email, page: pcsw.website, name: pcsw.name } : null,
    checkedOn: dates.at(-1) ?? null,
  };
  return <EmergencyView data={data} />;
}
