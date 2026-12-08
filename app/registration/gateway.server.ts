import type { Actor } from "../management/contracts";
import type { RegistrationGateway } from "./contracts";
import { mockRegistration } from "./mock.server";

// Replace this factory with the API adapter once its contract is available.
// `actor` is null for guests on the public pages.
export function registrationGateway(actor: Actor | null, _request: Request): RegistrationGateway {
  return mockRegistration(actor);
}
