/** The one digit formatter: Bangla digits in bn, Latin in en. Never use it on tel: hrefs, which stay Latin. */
const BN = "০১২৩৪৫৬৭৮৯";

export function digits(v: string | number, lang: string): string {
  const s = String(v);
  return lang === "bn" ? s.replace(/[0-9]/g, (d) => BN[+d]) : s;
}
