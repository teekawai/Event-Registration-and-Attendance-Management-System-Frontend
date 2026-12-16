export type Lang = "vi" | "en";

export const langs: readonly Lang[] = ["vi", "en"];
// NFR-09: the UI is Vietnamese unless the visitor chose otherwise.
export const defaultLang: Lang = "vi";

export const isLang = (value: unknown): value is Lang =>
  typeof value === "string" && (langs as readonly string[]).includes(value);

// Locale for dates and numbers.
export const numberLocale = (lang: Lang) => (lang === "en" ? "en-GB" : "vi-VN");

// Browser-only code (client actions) cannot read the HttpOnly cookie; <html lang> carries it.
export const clientLang = (): Lang => {
  const value = typeof document === "undefined" ? undefined : document.documentElement.lang;
  return isLang(value) ? value : defaultLang;
};
