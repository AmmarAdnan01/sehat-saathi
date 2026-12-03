import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Asset } from "expo-asset";
import { Directory, File, Paths } from "expo-file-system";
import { LocalReading, Unit } from "./health-types";
import { reportHtml } from "./report";
const directory = () => new Directory(Paths.cache, "health-reports");
export function clearReports() {
  const d = directory();
  if (d.exists) d.delete();
}
export async function shareReport(
  rows: LocalReading[],
  unit: Unit,
  days: number,
) {
  if (!rows.length || !(await Sharing.isAvailableAsync()))
    throw new Error("Sharing unavailable");
  const dir = directory();
  dir.create({ intermediates: true, idempotent: true });
  const asset = Asset.fromModule(
    require("../assets/fonts/NotoNaskhArabic.ttf"),
  );
  await asset.downloadAsync();
  const font = await new File(asset.localUri!).base64();
  const printed = await Print.printToFileAsync({
    html: reportHtml(rows, unit, days, font),
  });
  const file = new File(printed.uri);
  const target = new File(dir, `glucose-report-${Date.now()}.pdf`);
  file.move(target);
  await Sharing.shareAsync(target.uri, {
    mimeType: "application/pdf",
    UTI: "com.adobe.pdf",
  });
}
