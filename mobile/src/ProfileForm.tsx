import React, { useState } from "react";
import { router } from "expo-router";
import { View, Pressable } from "react-native";
import { RadioButton, Text, useTheme } from "react-native-paper";
import { useMutation } from "@tanstack/react-query";
import { Screen, Title, Field, Action } from "./ui";
import { useSession } from "./session";
import { t } from "./strings";
import { validate } from "./forms";
import { ApiError, Goal } from "./api";
export default function ProfileForm({
  onboarding = false,
}: {
  onboarding?: boolean;
}) {
  const s = useSession(),
    theme = useTheme(),
    [name, setName] = useState(s.user?.name || ""),
    [goal, setGoal] = useState(s.user?.goal || ""),
    [errors, setErrors] = useState<Record<string, string>>({}),
    [message, setMessage] = useState("");
  const mutation = useMutation({
    mutationFn: async () => {
      const data = { name: name.trim(), goal };
      const e = validate(data, "profile");
      setErrors(e);
      setMessage("");
      if (Object.keys(e).length) return;
      await s.call("profile", "PATCH", data);
      await s.reload();
      if (!onboarding) {
        s.setNotice(t.profileSaved);
        router.back();
      }
    },
    onError: (e) => {
      if (e instanceof ApiError) {
        setErrors(
          Object.fromEntries(
            Object.entries(e.errors).map(([k]) => [
              k,
              k === "name" ? t.nameError : t.goalError,
            ]),
          ),
        );
        setMessage(t.genericError);
      } else setMessage(t.networkError);
    },
  });
  const logout = useMutation({
    mutationFn: () => s.signOut(),
    onError: () => setMessage(t.genericError),
  });
  const options: { value: Goal; title: string; body: string }[] = [
    { value: "management", title: t.management, body: t.managementBody },
    { value: "prevention", title: t.prevention, body: t.preventionBody },
  ];
  return (
    <Screen>
      <Title
        title={onboarding ? t.onboardingTitle : t.editProfile}
        body={t.onboardingBody}
      />
      <Field
        label={t.name}
        value={name}
        onChange={setName}
        error={errors.name}
      />
      {options.map((option) => (
        <Pressable
          key={option.value}
          onPress={() => setGoal(option.value)}
          accessibilityRole="radio"
          accessibilityState={{ checked: goal === option.value }}
          accessibilityLabel={`${option.title}. ${option.body}`}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            paddingVertical: 18,
            borderBottomWidth: 1,
            borderColor: theme.colors.outlineVariant,
          }}
        >
          <RadioButton.Android
            value={option.value}
            status={goal === option.value ? "checked" : "unchecked"}
            onPress={() => setGoal(option.value)}
          />
          <View style={{ flex: 1, gap: 4 }}>
            <Text variant="titleMedium">{option.title}</Text>
            <Text>{option.body}</Text>
          </View>
        </Pressable>
      ))}
      <Text style={{ marginVertical: 16 }}>{t.goalHint}</Text>
      {!!errors.goal && (
        <Text style={{ color: theme.colors.error }}>{errors.goal}</Text>
      )}
      {!!message && <Text accessibilityLiveRegion="polite">{message}</Text>}
      <Action loading={mutation.isPending} onPress={() => mutation.mutate()}>
        {onboarding ? t.continue : t.save}
      </Action>
      {onboarding && (
        <>
          <Action
            mode="text"
            loading={logout.isPending}
            onPress={() => logout.mutate()}
          >
            {t.logout}
          </Action>
          <Action mode="text" onPress={() => router.push("/delete-account")}>
            {t.deleteAccount}
          </Action>
        </>
      )}
    </Screen>
  );
}
