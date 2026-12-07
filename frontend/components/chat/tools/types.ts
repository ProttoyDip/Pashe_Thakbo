import type { Need } from "@/lib/chat/plan";
import type { AgeBand, Bi } from "@/lib/chat/types";

/** What every in-chat tool receives. Tools report a result only after an action actually succeeded. */
export type ToolProps = {
  age: AgeBand | null | undefined;
  onAge: (a: AgeBand) => void;
  onResult: (r: { note: Bi; step?: Need }) => void;
};
