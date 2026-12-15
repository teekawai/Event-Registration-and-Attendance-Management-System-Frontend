import { numberLocale, type Lang } from "../i18n/lang";

// Number formats per language, built once: the report screens format many cells.
const cache = new Map<Lang, ReturnType<typeof build>>();
const build = (lang: Lang) => {
  const locale = numberLocale(lang);
  return {
    number: new Intl.NumberFormat(locale),
    percent: new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 2 }),
    rating: new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }),
  };
};

export function reportFormats(lang: Lang) {
  let formats = cache.get(lang);
  if (!formats) cache.set(lang, (formats = build(lang)));
  return formats;
}
