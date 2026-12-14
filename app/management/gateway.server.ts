import { dataMode } from "../api/config.server";
import { apiManagement } from "./api.server";
import type { Actor, ManagementGateway } from "./contracts";
import { mockManagement } from "./mock.server";

// API mode uses the HTTP adapter; the session tokens travel with the request (app/api/tokens.server.ts).
export function managementGateway(actor: Actor, _request: Request): ManagementGateway {
  return dataMode() === "api" ? apiManagement(actor) : mockManagement(actor);
}
