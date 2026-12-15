export type Lang = "vi" | "en";

export const langs: readonly Lang[] = ["vi", "en"];
// NFR-09: the UI is Vietnamese unless the visitor chose otherwise.
export const defaultLang: Lang = "vi";

export const isLang = (value: unknown): value is Lang =>
  typeof value === "string" && (langs as readonly string[]).includes(value);

// Locale for dates and numbers.
export const numberLocale = (lang: Lang) => (lang === "en" ? "en-GB" : "vi-VN");
