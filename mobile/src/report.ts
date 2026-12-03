import { LocalReading, Unit, inUnit } from "./health-types";
import { getLocale, t } from "./strings";
export const htmlEscape = (s: unknown) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
export function measurementTime(r: LocalReading) {
  const date = new Date(Date.parse(r.measured_at) + r.timezone_offset * 60000)
    .toISOString()
    .slice(0, 16)
    .replace("T", " ");
  const offset = Math.abs(r.timezone_offset);
  return `${date} UTC${r.timezone_offset >= 0 ? "+" : "-"}${String(Math.floor(offset / 60)).padStart(2, "0")}:${String(offset % 60).padStart(2, "0")}`;
}
export function reportHtml(
  rows: LocalReading[],
  unit: Unit,
  days: number,
  fontBase64: string,
  generated = new Date(),
) {
  const values = rows.map((r) => inUnit(r, unit)),
    min = Math.min(...values),
    max = Math.max(...values);
  const start = Date.parse(rows[0]?.measured_at || ""),
    end = Date.parse(rows[rows.length - 1]?.measured_at || "");
  const points = rows
    .map(
      (r, i) =>
        `${end === start ? 350 : 60 + ((Date.parse(r.measured_at) - start) / (end - start)) * 580},${150 - ((values[i] - min) / Math.max(1, max - min)) * 120}`,
    )
    .join(" ");
  const e = htmlEscape;
  return `<!doctype html><html lang="${getLocale()}" dir="${getLocale() === "en" ? "ltr" : "rtl"}"><head><meta charset="utf-8"><style>@font-face{font-family:Naskh;src:url(data:font/ttf;base64,${fontBase64})}body{font-family:${getLocale() === "en" ? "sans-serif" : "Naskh"};font-size:12pt;color:#172B23;padding:20px}h1{font-size:22pt}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #aaa;padding:8px;text-align:start}tr{break-inside:avoid}thead{display:table-header-group}.number{direction:ltr;unicode-bidi:isolate}svg{direction:ltr} @page{size:A4;margin:12mm}</style></head><body><h1>${e(t.report)}</h1><p>${e(t.range)}: <bdi dir="ltr">${days}</bdi> · ${e(t.generated)}: <bdi dir="ltr">${e(generated.toISOString())}</bdi></p><p>${e(t.reportNote)}</p>${rows.some((r) => r.dirty) ? `<p>${e(t.pendingReport)}</p>` : ""}<h2>${e(t.chart)} (${e(unit)})</h2><svg width="100%" height="200" viewBox="0 0 700 200"><text x="5" y="30">${max.toFixed(1)}</text><text x="5" y="155">${min.toFixed(1)}</text><polyline points="${points}" fill="none" stroke="#245C45" stroke-width="2"/>${points
    .split(" ")
    .map((p) => {
      const [x, y] = p.split(",");
      return `<circle cx="${x}" cy="${y}" r="3" fill="#245C45"/>`;
    })
    .join(
      "",
    )}<text x="60" y="185">${e(rows[0]?.measured_at.slice(0, 10))}</text><text x="640" y="185" text-anchor="end">${e(rows[rows.length - 1]?.measured_at.slice(0, 10))}</text></svg><table><thead><tr><th>${e(t.measuredAt)}</th><th>${e(t.value)}</th><th>${e(t.context)}</th><th>${e(t.syncStatus)}</th></tr></thead><tbody>${rows.map((r) => `<tr><td class="number">${e(measurementTime(r))}</td><td class="number">${e(r.value)} ${e(r.unit)}</td><td>${r.context ? e(t[r.context as "fasting"]) : ""}</td><td>${e(r.dirty ? t.pending : t.synced)}</td></tr>`).join("")}</tbody></table></body></html>`;
}
