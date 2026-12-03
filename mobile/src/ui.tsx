import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Icon,
  TouchableRipple,
  ActivityIndicator,
  Text,
  TextInput,
  MD3LightTheme,
  MD3DarkTheme,
  configureFonts,
  useTheme,
} from "react-native-paper";
import { t } from "./strings";
const fontConfig = {
  bodyLarge: { fontSize: 16, lineHeight: 25 },
  bodyMedium: { fontSize: 16, lineHeight: 24 },
};
export const lightTheme = {
  ...MD3LightTheme,
  roundness: 3,
  fonts: configureFonts({ config: fontConfig }),
  colors: {
    ...MD3LightTheme.colors,
    primary: "#245C45",
    onPrimary: "#FFFFFF",
    primaryContainer: "#D8EBDD",
    onPrimaryContainer: "#123A27",
    background: "#F7F7F0",
    surface: "#FFFFFF",
    onSurface: "#172B23",
    onSurfaceVariant: "#52645A",
    outline: "#69796F",
    error: "#A32626",
  },
};
export const darkTheme = {
  ...MD3DarkTheme,
  roundness: 3,
  fonts: configureFonts({ config: fontConfig }),
  colors: {
    ...MD3DarkTheme.colors,
    primary: "#A4D6B5",
    onPrimary: "#103826",
    primaryContainer: "#28543C",
    onPrimaryContainer: "#D8EBDD",
    background: "#111B16",
    surface: "#1A2720",
    onSurface: "#E3EBE4",
    onSurfaceVariant: "#BFCEC3",
    outline: "#8B9C90",
    error: "#FFB4AB",
  },
};
export function Screen({
  children,
  top = false,
}: {
  children: React.ReactNode;
  top?: boolean;
}) {
  const theme = useTheme();
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      edges={
        top ? ["top", "left", "right", "bottom"] : ["left", "right", "bottom"]
      }
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.page}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export function Title({ title, body }: { title: string; body?: string }) {
  return (
    <View style={{ gap: 12, marginBottom: 20 }}>
      <Text variant="headlineLarge" accessibilityRole="header">
        {title}
      </Text>
      {body && <Text variant="bodyLarge">{body}</Text>}
    </View>
  );
}
export function Field({
  label,
  value,
  onChange,
  secure = false,
  error,
  helper,
  email = false,
}: {
  label: string;
  value: string;
  onChange: (s: string) => void;
  secure?: boolean;
  error?: string;
  helper?: string;
  email?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const theme = useTheme();
  return (
    <View style={{ gap: 5, marginBottom: 16 }}>
      <TextInput
        style={
          email || secure
            ? { writingDirection: "ltr", textAlign: "left" }
            : undefined
        }
        mode="outlined"
        label={label}
        value={value}
        onChangeText={onChange}
        secureTextEntry={secure && !visible}
        autoCapitalize={email || secure ? "none" : "words"}
        autoCorrect={!email && !secure}
        keyboardType={email ? "email-address" : "default"}
        autoComplete={email ? "email" : secure ? "off" : "name"}
        error={!!error}
        right={
          secure ? (
            <TextInput.Icon
              icon={visible ? "eye-off-outline" : "eye-outline"}
              accessibilityLabel={visible ? t.hidePassword : t.showPassword}
              onPress={() => setVisible(!visible)}
            />
          ) : undefined
        }
      />
      {(error || helper) && (
        <Text
          variant="bodySmall"
          accessibilityLiveRegion="polite"
          style={error ? { color: theme.colors.error } : undefined}
        >
          {error || helper}
        </Text>
      )}
    </View>
  );
}
export function Action({
  children,
  onPress,
  loading = false,
  disabled = false,
  mode = "contained",
}: {
  children: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  mode?: "contained" | "outlined" | "text";
}) {
  const theme = useTheme();
  const inactive = disabled || loading;
  const color = inactive
    ? theme.colors.onSurfaceDisabled
    : mode === "contained"
      ? theme.colors.onPrimary
      : theme.colors.primary;
  return (
    <TouchableRipple
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={children}
      accessibilityState={{ disabled: inactive, busy: loading }}
      borderless
      style={{
        borderRadius: 26,
        marginVertical: 5,
        borderWidth: mode === "outlined" ? 1 : 0,
        borderColor: theme.colors.outline,
        backgroundColor:
          mode === "contained"
            ? inactive
              ? theme.colors.surfaceDisabled
              : theme.colors.primary
            : "transparent",
      }}
    >
      <View
        style={{
          minHeight: 52,
          paddingHorizontal: 20,
          paddingVertical: 14,
          flexDirection: "row",
          gap: 12,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {loading && <ActivityIndicator size={20} color={color} />}
        <Text
          variant="labelLarge"
          style={{ color, textAlign: "center", flexShrink: 1 }}
        >
          {children}
        </Text>
      </View>
    </TouchableRipple>
  );
}
export const styles = StyleSheet.create({
  page: {
    padding: 24,
    gap: 8,
    flexGrow: 1,
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
  },
  section: { marginVertical: 16, gap: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
});

export function ChoiceButtons({
  value,
  onValueChange,
  buttons,
}: {
  value: string;
  onValueChange: (value: string) => void;
  buttons: { value: string; label: string }[];
}) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}
    >
      {buttons.map((button) => {
        const selected = button.value === value;
        return (
          <TouchableRipple
            key={button.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={button.label}
            onPress={() => onValueChange(button.value)}
            style={{
              flexGrow: 1,
              flexBasis: 90,
              borderRadius: 24,
              borderWidth: 1,
              borderColor: theme.colors.outline,
              backgroundColor: selected
                ? theme.colors.primaryContainer
                : theme.colors.surface,
            }}
          >
            <View
              style={{
                minHeight: 48,
                paddingHorizontal: 12,
                paddingVertical: 12,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              {selected && (
                <Icon
                  source="check"
                  size={18}
                  color={theme.colors.onPrimaryContainer}
                />
              )}
              <Text
                style={{
                  flexShrink: 1,
                  textAlign: "center",
                  color: selected
                    ? theme.colors.onPrimaryContainer
                    : theme.colors.onSurface,
                }}
              >
                {button.label}
              </Text>
            </View>
          </TouchableRipple>
        );
      })}
    </View>
  );
}
