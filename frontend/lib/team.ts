import type { Bi } from "@/lib/legal/types";

const b = (bn: string, en: string): Bi => ({ bn, en });

/**
 * Team Last_Call — shown on the About page.
 *
 * CONTACT DETAILS: fill these in only with each member's own consent. Leave a field as "" to hide it.
 *   email    — e.g. "name@example.com"
 *   phone    — e.g. "01XXXXXXXXX" (shown as written; dialled without spaces/dashes)
 *   facebook — full profile link, e.g. "https://www.facebook.com/username"
 * Nothing here is invented: empty fields are simply not shown.
 */
export type Contact = { email: string; phone: string; facebook: string; whatsapp?: boolean };
export type Member = { id: string; name: Bi; role: Bi; tone: string; tape: string; tilt: number; face: string; contact: Contact };
// face: "x% y%" — where the face sits in the photo, used to centre round avatars

export const team: Member[] = [
  { id: "prottoy", face: "50% 37%", name: b("প্রত্যয় সাহা দীপ", "Prottoy Saha Dip"), role: b("দলনেতা · এআই ও ব্যাকএন্ড", "Team Lead · AI & Backend"), tone: "bg-mint text-teal", tape: "bg-sun/80", tilt: -3, contact: { email: "prottoysahadip2@gmail.com", phone: "01648075015", whatsapp: true, facebook: "https://www.facebook.com/prottoysaha.dip.9" } },
  { id: "sakin", face: "50% 15%", name: b("এস. এম. সাও মিও রশিদ সাকিন", "S.M. Sao Mio Rashid Sakin"), role: b("ফ্রন্টএন্ড ডেভেলপার", "Frontend Developer"), tone: "bg-peach text-coral", tape: "bg-mint", tilt: 2, contact: { email: "saomiorashid542@gmail.com", phone: "01968776048", facebook: "https://www.facebook.com/Sakin542" } },
  { id: "suchismita", face: "52% 35%", name: b("সুচিস্মিতা সরকার", "Suchismita Sarkar"), role: b("ইউএক্স ও বাংলা কনটেন্ট", "UX & Bangla Content"), tone: "bg-sun/60 text-teal-dark", tape: "bg-peach", tilt: -2, contact: { email: "suchismitarimi04@gmail.com", phone: "01789514211", facebook: "https://www.facebook.com/rimi.suchismita" } },
  { id: "eva", face: "58% 28%", name: b("ইভা জাহান", "Eva Jahan"), role: b("জেন্ডার ও ভুক্তভোগীর নিরাপত্তা প্রধান", "Gender & Survivor-Safety Lead"), tone: "bg-sage text-teal-dark", tape: "bg-sun/80", tilt: 3, contact: { email: "evajahan36212@gmail.com", phone: "01787131731", facebook: "https://www.facebook.com/evajahan212" } },
  { id: "thouhidul", face: "54% 31%", name: b("মো. তৌহিদুল ইসলাম", "Md. Thouhidul Islam"), role: b("আইন ও রেফারাল প্রধান", "Law & Referral Lead"), tone: "bg-mint text-teal", tape: "bg-peach", tilt: -2, contact: { email: "rakeythouhid952@gmail.com", phone: "01768298683", facebook: "https://www.facebook.com/profile.php?id=61589856154482" } },
];
