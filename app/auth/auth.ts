export const roleHome = {
  Admin: "/admin/events",
  Organiser: "/organiser/events",
  Staff: "/staff/sessions",
  Speaker: "/speaker/sessions",
  Participant: "/events",
} as const;

export type Role = keyof typeof roleHome;

// Order used for the landing page: management accounts keep their area, personal accounts
// (which always include Participant, A1) land on /events.
const homeOrder: Role[] = ["Admin", "Organiser", "Participant", "Staff", "Speaker"];

export function primaryRole(roles: readonly Role[]): Role {
  return homeOrder.find((role) => roles.includes(role)) ?? "Participant";
}

export function homeFor(roles: readonly Role[]) {
  return roleHome[primaryRole(roles)];
}

export const isRole = (value: unknown): value is Role =>
  typeof value === "string" && Object.hasOwn(roleHome, value);

export type AuthFormResult<Field extends string> = {
  errors?: Partial<Record<Field, string>>;
  message?: string;
};

export const emailPattern = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
