import type { Actor, ManagementGateway } from "./contracts";
import { mockManagement } from "./mock.server";

// Replace this factory with the API adapter once its contract is available.
// The request carries session information for the future server-side transport.
export function managementGateway(actor: Actor, _request: Request): ManagementGateway {
  return mockManagement(actor);
}
