import type { Actor } from "../management/contracts";
import type { OutcomesGateway } from "./contracts";
import { mockOutcomes } from "./mock.server";

export function outcomesGateway(actor: Actor, _request: Request): OutcomesGateway {
  return mockOutcomes(actor);
}
