import type { Metadata } from "next";
import { ChatExperience } from "@/components/chat/ChatExperience";
import { ChatDataProvider } from "@/components/chat/data";
import { getResourceLibrary } from "@/lib/resources/library";

// Neutral title on purpose (DESIGN.md §10).
export const metadata: Metadata = { title: "Pashe Thakbo" };

/**
 * Talk to Bondhu. The verified library is read on the server; the conversation itself runs in the
 * visitor's browser and lives only in memory.
 */
export default async function AssistantPage() {
  const library = await getResourceLibrary();
  return (
    <ChatDataProvider resources={library.resources} platforms={library.platforms} checkedOn={library.checkedOn}>
      <ChatExperience />
    </ChatDataProvider>
  );
}
