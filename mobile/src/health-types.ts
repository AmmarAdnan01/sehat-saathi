export type Unit = "mg/dL" | "mmol/L";
export type Reading = {
  uuid: string;
  value: number;
  unit: Unit;
  measured_at: string;
  timezone_offset: number;
  context: string | null;
  note: string | null;
  revision: number;
  deleted: boolean;
};
export type LocalReading = Reading & {
  dirty: boolean;
  generation: number;
  operation_id: string;
  conflict: Reading | null;
  error: boolean;
};
export type Reminder = {
  id: string;
  kind: "medication" | "glucose" | "appointment";
  at?: string;
  label: string;
  times: string[];
  days: number[];
  enabled: boolean;
};
export function normalizeNumber(value: string): string {
  return value
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x6f0))
    .replace(/٫/g, ".");
}
export function validReading(value: string, measured: string): boolean {
  value = normalizeNumber(value);
  return (
    /^\d+(\.\d{1,3})?$/.test(value) &&
    Number(value) > 0 &&
    Number(value) <= 999999999 &&
    Number.isFinite(Date.parse(measured)) &&
    Date.parse(measured) <= Date.now()
  );
}
export function inUnit(reading: Reading, unit: Unit): number {
  return reading.unit === unit
    ? reading.value
    : unit === "mg/dL"
      ? reading.value * 18.0182
      : reading.value / 18.0182;
}
export function dateRange(
  readings: LocalReading[],
  days: number,
  now = Date.now(),
): LocalReading[] {
  return readings
    .filter(
      (r) =>
        !r.deleted &&
        Date.parse(r.measured_at) >= now - days * 86400000 &&
        Date.parse(r.measured_at) <= now,
    )
    .sort((a, b) => Date.parse(a.measured_at) - Date.parse(b.measured_at));
}
export function validSchedule(times: string[], days: number[]): boolean {
  return (
    times.length > 0 &&
    times.length <= 6 &&
    new Set(times).size === times.length &&
    times.every((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)) &&
    days.length > 0 &&
    new Set(days).size === days.length &&
    days.every((d) => Number.isInteger(d) && d >= 1 && d <= 7)
  );
}
