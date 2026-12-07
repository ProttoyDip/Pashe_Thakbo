import type bn from "./locales/bn.json";
import type { Locale } from "./lib/i18n/config";

declare module "next-intl" {
  interface AppConfig {
    Messages: typeof bn;
    Locale: Locale;
  }
}
