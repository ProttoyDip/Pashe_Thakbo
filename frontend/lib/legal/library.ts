import { cacheLife } from "next/cache";
import { seedLibrary } from "./seed";
import type { FaqAnswer, LegalDocument, LegalEntry, LegalLibrary, LegalService } from "./types";

/**
 * Server-side loader for the verified legal library.
 *
 * Reads Supabase over its REST API with the PUBLISHABLE key only (Row Level Security must
 * allow read-only access to these views). The service-role key is never used here.
 *
 * Expected read-only views (snake_case JSON columns map onto ./types):
 *   legal_entries · legal_documents · legal_services · legal_faq
 *
 * If Supabase isn't configured or a request fails, the team-checked seed library (./seed.ts) is used:
 * general practical guidance with public sources, clearly labelled — never legal interpretation.
 */
export async function getLegalLibrary(): Promise<LegalLibrary> {
  "use cache";
  cacheLife("hours");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  // Until the lawyer-verified library is connected, use the team-checked seed (general guidance only).
  if (!url || !key) return seedLibrary;

  const read = async <T,>(view: string): Promise<T[]> => {
    const res = await fetch(`${url}/rest/v1/${view}?select=*`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!res.ok) throw new Error(`${view}: ${res.status}`);
    return (await res.json()) as T[];
  };

  try {
    const [entries, documents, services, faq] = await Promise.all([
      read<LegalEntry>("legal_entries"),
      read<LegalDocument>("legal_documents"),
      read<LegalService>("legal_services"),
      read<FaqAnswer>("legal_faq"),
    ]);
    return { entries, documents, services, faq, origin: "supabase" };
  } catch {
    return seedLibrary;
  }
}
