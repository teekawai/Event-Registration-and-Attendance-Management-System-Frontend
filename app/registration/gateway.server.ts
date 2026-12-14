import { dataMode } from "../api/config.server";
import type { Actor } from "../management/contracts";
import { apiRegistration } from "./api.server";
import type { RegistrationGateway } from "./contracts";
import { mockRegistration } from "./mock.server";

// SEVENT_DATA_MODE selects the backend API or the in-memory mock (docs/huong-dan-tich-hop-backend.md).
// `actor` is null for guests on the public pages.
export function registrationGateway(actor: Actor | null, _request: Request): RegistrationGateway {
  return dataMode() === "api" ? apiRegistration(actor) : mockRegistration(actor);
}
