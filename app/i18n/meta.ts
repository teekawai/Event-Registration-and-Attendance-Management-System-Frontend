import { defaultLang, isLang, type Lang } from "./lang";

type MetaMatch = { id: string; loaderData?: unknown } | undefined;

// Language for `meta` exports: the root loader data is always among the matches.
export function metaLang(matches: readonly MetaMatch[]): Lang {
  const data = matches.find((match) => match?.id === "root")?.loaderData;
  const lang = typeof data === "object" && data !== null && "lang" in data ? data.lang : undefined;
  return isLang(lang) ? lang : defaultLang;
}

export const metaT = <T>(matches: readonly MetaMatch[], dict: Record<Lang, T>): T =>
  dict[metaLang(matches)];
