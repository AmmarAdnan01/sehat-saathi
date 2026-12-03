import React, { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { Text, Divider } from "react-native-paper";
import { Screen, Title, Action } from "../src/ui";
import { useHealth } from "../src/health";
import HealthGate from "../src/HealthGate";
import { dateRange } from "../src/health-types";
import GlucoseChart from "../src/GlucoseChart";
import { shareReport } from "../src/pdf";
import { measurementTime } from "../src/report";
import { t } from "../src/strings";
function Preview() {
  const h = useHealth(),
    params = useLocalSearchParams<{ days: string }>();
  const days = [7, 30, 90].includes(Number(params.days))
    ? Number(params.days)
    : 30;
  const [rows] = useState(() => dateRange(h.rows, days)),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <Screen>
      <Title title={t.preview} body={t.reportNote} />
      <Text>
        {t.range}: {days}
      </Text>
      {rows.some((r) => r.dirty) && <Text>{t.pendingReport}</Text>}
      <GlucoseChart rows={rows} unit={h.unit} />
      {rows.map((r) => (
        <React.Fragment key={r.uuid}>
          <Text>
            {r.value} {r.unit} · {measurementTime(r)}
          </Text>
          {r.context && <Text>{t[r.context as "fasting"]}</Text>}
          <Divider />
        </React.Fragment>
      ))}
      {!!error && <Text>{error}</Text>}
      <Action
        disabled={!rows.length}
        loading={busy}
        onPress={() => {
          setBusy(true);
          setError("");
          shareReport(rows, h.unit, days)
            .catch(() => setError(t.exportError))
            .finally(() => setBusy(false));
        }}
      >
        {t.share}
      </Action>
    </Screen>
  );
}
export default function Report() {
  return (
    <HealthGate>
      <Preview />
    </HealthGate>
  );
}
