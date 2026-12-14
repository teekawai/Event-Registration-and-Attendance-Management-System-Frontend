import type { Actor } from "../management/contracts";
import type { ReportingGateway } from "./contracts";
import { mockReporting } from "./mock.server";

export function reportingGateway(actor: Actor, _request: Request): ReportingGateway {
  return mockReporting(actor);
}
