import type { ExpoConfig, ConfigContext } from "expo/config";
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "Sehat Saathi",
  android: {
    ...config.android,
    package:
      process.env.SEHAT_LOCAL_QA === "1"
        ? "com.ammaradnan.sehatsaathi.qa"
        : config.android?.package,
    permissions: [
      ...(config.android?.permissions || []),
      "android.permission.SCHEDULE_EXACT_ALARM",
      "android.permission.RECEIVE_BOOT_COMPLETED",
    ],
  },
  slug: "sehat-saathi",
  // Explicitly enable cleartext only for the local emulator verification build.
  // The distributed APK keeps Android's HTTPS-only default.
  plugins: [
    ...(config.plugins || []),
    [
      "expo-build-properties",
      {
        android: {
          buildArchs: ["arm64-v8a", "armeabi-v7a"],
          compileSdkVersion: 37,
          targetSdkVersion: 36,
          buildToolsVersion: "37.0.0",
        },
      },
    ],
    "./plugins/local-network",
    ["expo-sqlite", { useSQLCipher: true }],
    ["expo-localization", { supportsRTL: true }],
    "expo-notifications",
    "./plugins/time-change",
    "@react-native-community/datetimepicker",
    "expo-sharing",
    "expo-asset",
  ],
});
