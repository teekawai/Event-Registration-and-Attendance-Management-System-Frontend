import { data, redirect } from "react-router";
import { requireRole } from "../auth/session.server";
import { ManagementError, type ExecuteResult, type Status } from "./contracts";
import { managementGateway } from "./gateway.server";

export const noStore = () => ({ "Cache-Control": "no-store" });
export const isAdminArea = (url: URL) => /^\/admin(?:\/|$)/i.test(url.pathname);
export const eventListPath = (url: URL) => isAdminArea(url) ? "/admin/events" : "/organiser/events";

export function managementActor(request: Request, url: URL) {
  return requireRole(request, url, isAdminArea(url) ? "Admin" : "Organiser");
}

export async function getManagement(request: Request, url: URL) {
  return managementGateway(await managementActor(request, url), request);
}

export async function loadManagement<T>(work: () => Promise<T>) {
  try {
    return await work();
  } catch (error) {
    if (error instanceof ManagementError) {
      if (error.status === 403) throw redirect("/403");
      throw data({ message: error.message }, { status: error.status });
    }
    throw error;
  }
}

export async function mutate<T>(work: () => Promise<T>) {
  try {
    return await work();
  } catch (error) {
    if (error instanceof ManagementError) {
      return data({ message: error.message, fields: error.fields, status: error.status, code: error.code }, { status: error.status });
    }
    throw error;
  }
}

// A tab region keeps its own error message; redirects (e.g. an expired session) and 403 leave the region.
export async function loadRegion<T>(work: Promise<T>) {
  try {
    return { value: await work, error: null };
  } catch (error) {
    if (!(error instanceof ManagementError) || error.status === 403) throw error;
    return { value: null, error: error.message };
  }
}

// FR-OR-04 bước 4, FR-OR-05, A4, BR-08: the activation code is shown once, with how to use it.
export function assignMessage(email: string, result: ExecuteResult) {
  if (!result.activationCode) return "Đã cập nhật sự kiện.";
  return [
    `${result.accountCreated ? "Đã tạo tài khoản chưa kích hoạt và phân công" : "Đã phân công"} ${email}.`,
    `Mã kích hoạt: ${result.activationCode}.`,
    `Báo người này vào trang Đăng ký, nhập đúng email ${email} và mã trên để kích hoạt tài khoản.`,
    result.accountCreated ? "" : "Mã cũ của tài khoản này không còn dùng được.",
    "Mã chỉ hiển thị một lần. Nếu người này làm mất mã, hãy gỡ rồi gán lại để nhận mã mới.",
  ].filter(Boolean).join(" ");
}

export function formValues(form: FormData) {
  const value = (name: string) => String(form.get(name) ?? "").trim();
  const integer = (name: string) => Number(value(name));
  const date = (name: string) => {
    const local = value(name);
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(local)) return "";
    const timestamp = Date.parse(local + "+07:00");
    if (!Number.isFinite(timestamp)) return "";
    const original = new Date(timestamp + 7 * 3_600_000).toISOString();
    return original.startsWith(local) ? new Date(timestamp).toISOString() : "";
  };
  return {
    intent: value("intent"), value, integer,
    id: value("id") ? integer("id") : undefined,
    sessionId: value("sessionId") ? integer("sessionId") : undefined,
    account: () => ({
      email: value("email").toLowerCase(), fullName: value("fullName"), password: String(form.get("password") ?? ""),
      phone: value("phone"), organization: value("organization"),
    }),
    event: () => ({
      name: value("name"), description: value("description"), categoryId: integer("categoryId"), organiserId: integer("organiserId"),
      startAt: date("startAt"), endAt: date("endAt"), registrationDeadline: date("registrationDeadline"),
    }),
    session: () => ({
      title: value("title"), venueId: integer("venueId"), capacity: integer("capacity"), startAt: date("startAt"), endAt: date("endAt"),
    }),
    transition: () => ({ status: value("status") as Status, note: value("note") }),
  };
}
