import { t } from "./strings";
export function validate(
  fields: Record<string, string>,
  kind: string,
): Record<string, string> {
  const e: Record<string, string> = {};
  if (
    "email" in fields &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())
  )
    e.email = t.emailError;
  if (
    "password" in fields &&
    (kind === "register" || kind === "password") &&
    fields.password.length < 10
  )
    e.password = t.passwordError;
  if ("password" in fields && !fields.password) e.password = t.passwordRequired;
  if (
    "password_confirmation" in fields &&
    fields.password !== fields.password_confirmation
  )
    e.password_confirmation = t.confirmError;
  if ("current_password" in fields && !fields.current_password)
    e.current_password = t.passwordRequired;
  if (
    "name" in fields &&
    (!fields.name.trim() || fields.name.trim().length > 80)
  )
    e.name = t.nameError;
  if ("goal" in fields && !["management", "prevention"].includes(fields.goal))
    e.goal = t.goalError;
  return e;
}
