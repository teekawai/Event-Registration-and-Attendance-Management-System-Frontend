import { data, redirect } from "react-router";
import { currentSession, rolesOf } from "../auth/session.server";
import { ManagementError, type Actor } from "../management/contracts";
import type { Download } from "./contracts";
import { reportingGateway } from "./gateway.server";
import { parseReportFilter } from "./report.server";

export async function reportActor(request: Request) {
  const { user } = await currentSession(request);
  if (!user) throw new Response("Cần đăng nhập.", { status: 401 });
  // Admin and Organiser are separate single-role accounts (A1).
  const role = rolesOf(user).find((item) => item === "Admin" || item === "Organiser");
  if (!role) throw new Response("Không có quyền.", { status: 403 });
  return { ...user, role };
}

export function fileResponse(file: Download) {
  return new Response(file.body, {
    headers: {
      "Content-Type": file.type,
      "Content-Disposition": `attachment; filename="${file.name}"`,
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
  try {
    const filter = parseReportFilter(query, eventId);
    const report = await gateway.report(filter);
    let detail;
    let detailError;
    const group = query.get("detailGroup");
    if (group) {
      try {
        detail = await gateway.details(
          filter,
          Number(group),
          query.get("detailStatus") ?? "total",
          new URLSearchParams({ page: query.get("detailPage") ?? "1" }),
        );
      } catch (error) {
        if (error instanceof ManagementError && error.status === 403) throw error;
        detailError = "Không tải được chi tiết. Hãy tải lại bảng và thử lại.";
      }
    }
    return { filter, report, detail, detailError, error: undefined };
  } catch (error) {
    if (error instanceof ManagementError && error.status === 403) throw redirect("/403");
    return {
      filter: undefined,
      report: undefined,
      detail: undefined,
      detailError: undefined,
      error: error instanceof ManagementError ? error.message : "Không thể tải báo cáo.",
    };
  }
}
