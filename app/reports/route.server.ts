import { data, redirect } from "react-router";
import { currentSession, rolesOf, sessionUnverifiedMessage } from "../auth/session.server";
import { langOf, tFor } from "../i18n/lang.server";
import common from "../i18n/messages/common";
import reports from "../i18n/messages/reports";
import { ManagementError, type Actor } from "../management/contracts";
import type { Download, ReportDetail } from "./contracts";
import { reportingGateway } from "./gateway.server";
import { parseReportFilter } from "./report.server";

export async function reportActor(request: Request) {
  const { user, unverified } = await currentSession(request);
  // The API was unreachable: the session is neither confirmed nor dropped, so this is not a 401.
  if (unverified)
    throw data(
      // The exported constant is the Vietnamese text; English comes from the dictionary.
      {
        message: langOf(request) === "en" ? common.en.sessionUnverified : sessionUnverifiedMessage,
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  if (!user) throw new Response(tFor(request, reports).signInRequired, { status: 401 });
  // Admin and Organiser are separate single-role accounts (A1).
  const role = rolesOf(user).find((item) => item === "Admin" || item === "Organiser");
  if (!role) throw new Response(tFor(request, reports).noPermission, { status: 403 });
  return { ...user, role };
}

export function fileResponse(file: Download) {
  // The name comes from the API: keep it inside the quoted filename that DownloadButtons reads.
  const name = file.name.replace(/[^\w.-]/g, "_") || "download";
  // Copy API bytes into a plain ArrayBuffer-backed view accepted as a Response body.
  const body = typeof file.body === "string" ? file.body : new Uint8Array(file.body);
  return new Response(body, {
    headers: {
      "Content-Type": file.type,
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export function reportResponseError(error: unknown): never {
  if (error instanceof ManagementError)
    throw data({ message: error.message }, { status: error.status });
  throw error;
}

export async function loadReport(
  request: Request,
  actor: Actor,
  query: URLSearchParams,
  eventId?: number,
) {
  const gateway = reportingGateway(actor, request);
  const t = tFor(request, reports);
  try {
    const filter = parseReportFilter(query, eventId, undefined, langOf(request));
    const report = await gateway.report(filter);
    let detail: ReportDetail | undefined;
    let detailError: string | undefined;
    const groupId = query.get("detailGroup");
    if (groupId) {
      // The drilled row comes from the table that was just loaded with the same filter (#53).
      const group = report.groups.find((item) => item.id === Number(groupId));
      if (!group) detailError = t.groupChanged;
      else
        try {
          const rows = await gateway.details(
            filter,
            group.id,
            query.get("detailStatus") ?? "total",
            new URLSearchParams({ page: query.get("detailPage") ?? "1" }),
          );
          detail = { ...rows, group: { id: group.id, label: group.label } };
        } catch (error) {
          if (error instanceof Response) throw error;
          if (error instanceof ManagementError && error.status === 403) throw error;
          detailError = error instanceof ManagementError ? error.message : t.detailFailed;
        }
    }
    return { filter, report, detail, detailError, error: undefined };
  } catch (error) {
    // Redirects (expired session, FR-CM-02) must reach the router.
    if (error instanceof Response) throw error;
    if (error instanceof ManagementError && error.status === 403) throw redirect("/403");
    return {
      filter: undefined,
      report: undefined,
      detail: undefined,
      detailError: undefined,
      error: error instanceof ManagementError ? error.message : t.reportFailed,
    };
  }
}
