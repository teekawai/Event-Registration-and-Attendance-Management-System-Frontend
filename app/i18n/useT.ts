import { useRouteLoaderData } from "react-router";
import { defaultLang, isLang, type Lang } from "./lang";

// Language of the current request, from the root loader. Error boundaries may render without it.
export function useLang(): Lang {
  const data = useRouteLoaderData<{ lang?: unknown }>("root");
  return isLang(data?.lang) ? data.lang : defaultLang;
}

export const useT = <T>(dict: Record<Lang, T>): T => dict[useLang()];
