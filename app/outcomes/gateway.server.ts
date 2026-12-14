import { dataMode } from "../api/config.server";
import type { Actor } from "../management/contracts";
import { apiOutcomes } from "./api.server";
import type { OutcomesGateway } from "./contracts";
import { mockOutcomes } from "./mock.server";

// Endpoints #44–49.
export function outcomesGateway(actor: Actor, _request: Request): OutcomesGateway {
  return dataMode() === "api" ? apiOutcomes() : mockOutcomes(actor);
}
