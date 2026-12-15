import { langOf } from "../i18n/lang.server";
import { fileResponse, reportActor, reportResponseError } from "../reports/route.server";
import { reportingGateway } from "../reports/gateway.server";
import { parseReportFilter } from "../reports/report.server";
import type { Route } from "./+types/report-download";

export async function loader({ request, url, params }: Route.LoaderArgs) {
  const actor = await reportActor(request);
  const gateway = reportingGateway(actor, request);
  try {
    if (params.kind === "schema") return fileResponse(await gateway.schema());
    const eventId = url.searchParams.has("eventId")
      ? Number(url.searchParams.get("eventId"))
      : undefined;
    if (params.kind === "registrations")
      return fileResponse(await gateway.exportRegistrations(eventId ?? 0));
    if (params.kind === "summary") {
      if (eventId !== undefined && (!Number.isSafeInteger(eventId) || eventId < 1))
        throw new Response(null, { status: 400 });
      return fileResponse(
        await gateway.exportReport(
          parseReportFilter(url.searchParams, eventId, undefined, langOf(request)),
          url.searchParams.get("format") ?? "",
        ),
      );
    }
    throw new Response(null, { status: 404 });
  } catch (error) {
    return reportResponseError(error);
  }
}
