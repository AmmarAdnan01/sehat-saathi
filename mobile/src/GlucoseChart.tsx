import React from "react";
import { View } from "react-native";
import Svg, { Circle, Polyline, Line, Text as SvgText } from "react-native-svg";
import { useTheme, Text } from "react-native-paper";
import { Reading, Unit, inUnit } from "./health-types";
import { t } from "./strings";
export function chartPoints(rows: Reading[], unit: Unit) {
  const values = rows.map((r) => inUnit(r, unit));
  const min = Math.min(...values),
    max = Math.max(...values),
    span = Math.max(max - min, 1);
  const start = rows.length ? Date.parse(rows[0].measured_at) : 0,
    end = rows.length ? Date.parse(rows[rows.length - 1].measured_at) : 0;
  return rows.map((r, i) => ({
    x:
      end === start
        ? 170
        : 45 + ((Date.parse(r.measured_at) - start) / (end - start)) * 265,
    y: 145 - ((values[i] - min) / span) * 115,
  }));
}
export default function GlucoseChart({
  rows,
  unit,
}: {
  rows: Reading[];
  unit: Unit;
}) {
  const theme = useTheme();
  if (!rows.length) return <Text>{t.emptyReadings}</Text>;
  const points = chartPoints(rows, unit);
  const values = rows.map((r) => inUnit(r, unit));
  return (
    <View
      accessible
      accessibilityLabel={`${t.chart}, ${unit}. ${t.readings}: ${rows.length}.`}
    >
      <Text variant="titleMedium">
        {t.chart} ({unit})
      </Text>
      <Svg width="100%" height={190} viewBox="0 0 340 190">
        <Line
          x1={45}
          y1={155}
          x2={315}
          y2={155}
          stroke={theme.colors.outline}
        />
        <SvgText x={3} y={30} fill={theme.colors.onSurface} fontSize={11}>
          {Math.max(...values).toFixed(1)}
        </SvgText>
        <SvgText x={3} y={148} fill={theme.colors.onSurface} fontSize={11}>
          {Math.min(...values).toFixed(1)}
        </SvgText>
        <Polyline
          points={points.map((p) => `${p.x},${p.y}`).join(" ")}
          fill="none"
          stroke={theme.colors.primary}
          strokeWidth={2}
        />
        {points.map((p, i) => (
          <Circle
            key={rows[i].uuid}
            cx={p.x}
            cy={p.y}
            r={3}
            fill={theme.colors.primary}
          />
        ))}
        <SvgText x={45} y={180} fontSize={11} fill={theme.colors.onSurface}>
          {new Date(rows[0].measured_at).toLocaleDateString()}
        </SvgText>
        <SvgText
          x={310}
          y={180}
          textAnchor="end"
          fontSize={11}
          fill={theme.colors.onSurface}
        >
          {new Date(rows[rows.length - 1].measured_at).toLocaleDateString()}
        </SvgText>
      </Svg>
    </View>
  );
}
