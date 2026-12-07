"use client";

import { usePathname } from "next/navigation";
import { crisisRoutes } from "@/lib/routes";

export function useIsCrisisScreen() {
  const pathname = usePathname();
  return crisisRoutes.includes(pathname);
}
