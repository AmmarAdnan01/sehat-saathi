import { useSyncExternalStore } from "react";
import * as SecureStore from "expo-secure-store";
import * as Localization from "expo-localization";
import { I18nManager } from "react-native";
import { reloadAppAsync } from "expo";
import { Locale, changeLocale, getLocale, subscribeLocale } from "./strings";
export const useLocale = () =>
  useSyncExternalStore(subscribeLocale, getLocale, getLocale);
export async function loadLocale() {
  const stored = await SecureStore.getItemAsync("sehat.locale");
  const detected = Localization.getLocales()[0]?.languageCode;
  const next = (stored || detected || "en") as Locale;
  const selected = ["en", "ur", "sd"].includes(next) ? next : "en";
  changeLocale(selected);
  if (I18nManager.isRTL !== (selected !== "en")) {
    I18nManager.allowRTL(true);
    I18nManager.forceRTL(selected !== "en");
    await reloadAppAsync("Language direction");
  }
}
export async function selectLocale(next: Locale) {
  await SecureStore.setItemAsync("sehat.locale", next);
  changeLocale(next);
  const rtl = next !== "en";
  if (I18nManager.isRTL !== rtl) {
    I18nManager.allowRTL(true);
    I18nManager.forceRTL(rtl);
    await reloadAppAsync("Language direction changed");
  }
}
