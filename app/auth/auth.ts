export const roleHome = {
  Admin: "/admin/events",
  Organiser: "/organiser/events",
  Staff: "/staff/sessions",
  Speaker: "/speaker/sessions",
  Participant: "/events",
} as const;

export type Role = keyof typeof roleHome;

export type AuthFormResult<Field extends string> = {
  errors?: Partial<Record<Field, string>>;
  message?: string;
};

export const emailPattern = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
