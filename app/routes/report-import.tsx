import { data, isRouteErrorResponse } from "react-router";
import { ManagementError } from "../management/contracts";
import { maxXmlBytes } from "../reports/contracts";
import { reportingGateway } from "../reports/gateway.server";
import { reportActor } from "../reports/route.server";
import { schemaError } from "../reports/xml-schema.server";
import type { Route } from "./+types/report-import";

const uncertainMessage =
  "Chưa xác định được kết quả nhập. Hãy tải lại danh sách đăng ký và kiểm tra trước khi nhập lại.";

// Bound the multipart buffer even when the uploader omits Content-Length.
async function readUpload(request: Request) {
  const limit = maxXmlBytes + 64 * 1024;
  const type = request.headers.get("Content-Type") ?? "";
  if (
    !/^multipart\/form-data\b/i.test(type) ||
    Number(request.headers.get("Content-Length")) > limit ||
    !request.body
  )
    return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let bytes = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > limit) {
        await reader.cancel();
        return null;
      }
      chunks.push(new Uint8Array(value));
    }
    const form = await new Response(new Blob(chunks), {
      headers: { "Content-Type": type },
    }).formData();
    const upload = form.get("file");
    return form.getAll("file").length === 1 && upload instanceof File ? upload : null;
  } catch {
    return null;
  }
}

export async function action({ request, params }: Route.ActionArgs) {
  const actor = await reportActor(request);
  try {
    const file = await readUpload(request);
    const result = await reportingGateway(actor, request).importRegistrations(
      Number(params.eventId),
      file,
    );
    return "stage" in result ? data({ ...result, code: "XML_INVALID" }, { status: 400 }) : result;
  } catch (error) {
    if (!(error instanceof ManagementError)) throw error;
    // The import is one transaction: after a timeout or lost connection it may or may not have been
    // committed, so the form stays locked until the list is reloaded and checked (GĐ6, FR-OR-14).
    if (error.code === "NETWORK_ERROR")
      return {
        uncertain: true,
        message: uncertainMessage,
      };
    return data({ message: error.message, code: error.code }, { status: error.status });
  }
}

export async function clientAction({ serverAction }: Route.ClientActionArgs) {
  try {
    return await serverAction();
  } catch (error) {
    if (error instanceof Response || isRouteErrorResponse(error)) throw error;
    return { uncertain: true, message: uncertainMessage };
  }
}

export function loader() {
  return new Response(JSON.stringify(schemaError("Chọn tệp để nhập.")), {
    status: 405,
    headers: { Allow: "POST", "Content-Type": "application/json" },
  });
}
