import { defaultLang, type Lang } from "../i18n/lang";
import publicText from "../i18n/messages/public";
import { ManagementError } from "../management/contracts";
import type { RegistrationDetail, RegistrationGateway } from "./contracts";

export type RegistrationDrawerData = { id: number } & (
  { detail: RegistrationDetail; error?: undefined } | { detail?: undefined; error: string }
);

// The "Chi tiết đăng ký" drawer (FR-OR-07) reports 403/404 inside itself instead of failing
// the whole page, and never keeps the data of a registration that cannot be shown.
export async function loadRegistrationDrawer(
  gateway: RegistrationGateway,
  id: number,
  lang: Lang = defaultLang,
): Promise<RegistrationDrawerData> {
  try {
    return { id, detail: await gateway.registration(id) };
  } catch (error) {
    if (!(error instanceof ManagementError) || (error.status !== 403 && error.status !== 404)) {
      throw error;
    }
    return {
      id,
      error: error.status === 403 ? publicText[lang].drawerForbidden : publicText[lang].drawerGone,
    };
  }
}
