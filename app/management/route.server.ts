import { data, redirect } from "react-router";
import { requireRole } from "../auth/mock-auth.server";
import { ManagementError, type Status } from "./contracts";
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
