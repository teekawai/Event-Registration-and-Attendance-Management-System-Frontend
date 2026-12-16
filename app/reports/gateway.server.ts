import { dataMode } from "../api/config.server";
import { langOf } from "../i18n/lang.server";
import type { Actor } from "../management/contracts";
import { apiReporting } from "./api.server";
import type { ReportingGateway } from "./contracts";
import { mockReporting } from "./mock.server";

// SEVENT_DATA_MODE picks the real API (#50–#56) or the in-memory mock.
export function reportingGateway(actor: Actor, request: Request): ReportingGateway {
  const lang = langOf(request);
  return dataMode() === "api" ? apiReporting(actor, lang) : mockReporting(actor, lang);
}
