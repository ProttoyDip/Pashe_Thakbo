import bn from "@/locales/bn.json";
import en from "@/locales/en.json";

export const locales = ["bn", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "bn";

/** Typing `en` as `typeof bn` makes a missing English key a type error (and fails the build). */
export const messages: Record<Locale, typeof bn> = { bn, en };

export const localeNames: Record<Locale, string> = { bn: "বাংলা", en: "English" };
