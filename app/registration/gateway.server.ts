import { dataMode } from "../api/config.server";
import { langOf } from "../i18n/lang.server";
import type { Actor } from "../management/contracts";
import { apiRegistration } from "./api.server";
import type { RegistrationGateway } from "./contracts";
import { mockRegistration } from "./mock.server";

// SEVENT_DATA_MODE selects the backend API or the in-memory mock (docs/huong-dan-tich-hop-backend.md).
// `actor` is null for guests on the public pages.
export function registrationGateway(actor: Actor | null, request: Request): RegistrationGateway {
  const lang = langOf(request);
  return dataMode() === "api" ? apiRegistration(actor, lang) : mockRegistration(actor, lang);
}
