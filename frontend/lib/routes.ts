/** Central route table. URLs stay neutral (no sensitive words), per DESIGN.md §10. */
export const routes = {
  home: "/",
  help: "/help",
  assistant: "/assistant",
  evidence: "/evidence",
  takedown: "/takedown",
  legal: "/legal",
  resources: "/resources",
  family: "/family",
  awareness: "/awareness",
  about: "/about",
  privacy: "/privacy",
  safety: "/safety",
  emergency: "/emergency",
  start: "/start",
} as const;

export type RouteKey = keyof typeof routes;

/** Primary navigation, in display order. `key` maps to `nav.<key>` in the dictionaries. */
export const primaryNav = [
  { key: "home", href: routes.home },
  { key: "help", href: routes.help },
  { key: "legal", href: routes.legal },
  { key: "resources", href: routes.resources },
  { key: "about", href: routes.about },
] as const;

/** Screens that must stay completely still (no decorative motion, no Bondhu animation). */
export const crisisRoutes: readonly string[] = [routes.emergency, routes.start];
