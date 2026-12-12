import type { Metadata } from "next";
import { StoryHome } from "@/components/agent/StoryHome";

// Neutral title on purpose (DESIGN.md §10).
export const metadata: Metadata = { title: "Pashe Thakbo" };

/**
 * Talk to Bondhu: the story first (typed, spoken or a voice note) -> /api/story -> the streamed /api/chat with the
 * server's quick replies -> the case-file offer. A danger answer shows only the crisis screen. The conversation lives
 * only in the visitor's browser memory.
 */
export default function AssistantPage() {
  return <StoryHome />;
}
