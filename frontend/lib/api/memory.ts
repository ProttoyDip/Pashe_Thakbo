/**
 * What the screens share (her story, the type, her evidence metadata) lives here, in this tab's
 * memory only: never localStorage, cookies or URLs. Quick exit wipes it.
 */
import { useSyncExternalStore } from "react";
import { resetSession, type AbuseCode, type S } from "./client";

export type Memory = {
  ageBand: "adult" | "under18";
  story: string;
  abuseCode: AbuseCode | null;
  evidence: S["EvidenceItem"][];
};

const EMPTY: Memory = { ageBand: "adult", story: "", abuseCode: null, evidence: [] };
let mem: Memory = EMPTY;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function useMemory(): Memory {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => mem,
    () => EMPTY,
  );
}

export function setMemory(patch: Partial<Memory>) {
  mem = { ...mem, ...patch };
  emit();
}

export function wipeMemory() {
  mem = EMPTY;
  resetSession();
  emit();
}
