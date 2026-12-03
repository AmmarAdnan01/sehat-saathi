import React, { useState } from "react";
import { Link, router } from "expo-router";
import { Text, useTheme } from "react-native-paper";
import { useMutation } from "@tanstack/react-query";
import { Screen, Title, Field, Action } from "./ui";
import { t } from "./strings";
import { validate } from "./forms";
import { ApiError, request, Session } from "./api";
import { useSession } from "./session";
type Kind = "login" | "register" | "forgot" | "password" | "delete";
export default function AccountForm({ kind }: { kind: Kind }) {
  const s = useSession(),
    theme = useTheme();
  const [values, setValues] = useState<Record<string, string>>({
      email: "",
      password: "",
      password_confirmation: "",
      current_password: "",
    }),
    [errors, setErrors] = useState<Record<string, string>>({}),
    [message, setMessage] = useState("");
  const fields =
    kind === "forgot"
      ? ["email"]
      : kind === "password"
        ? ["current_password", "password", "password_confirmation"]
        : kind === "delete"
          ? ["password"]
          : kind === "register"
            ? ["email", "password", "password_confirmation"]
            : ["email", "password"];
  const title = {
    login: t.login,
    register: t.createAccount,
    forgot: t.resetTitle,
    password: t.changePassword,
    delete: t.deleteTitle,
  }[kind];
  const body = {
    login: t.emailHint,
    register: t.passwordHint,
    forgot: t.resetBody,
    password: t.passwordHint,
    delete: t.deleteBody,
  }[kind];
  const mutation = useMutation({
    mutationFn: async () => {
      const data = Object.fromEntries(
        fields.map((key) => [
          key,
          key === "email" ? values[key].trim().toLowerCase() : values[key],
        ]),
      );
      const found = validate(data, kind);
      setErrors(found);
      setMessage("");
      if (Object.keys(found).length) return;
      if (kind === "login" || kind === "register") {
        const session = await request<Session>(kind, {
          method: "POST",
          body: data,
        });
        await s.accept(session);
      }
      if (kind === "forgot") {
        await request("forgot-password", { method: "POST", body: data });
        setMessage(t.resetSent);
      }
      if (kind === "password") {
        await s.call("password", "PUT", data);
        await s.end(t.passwordChanged);
      }
      if (kind === "delete") {
        await s.call("account", "DELETE", data);
        await s.end(t.deleted, true);
      }
    },
    onError: (e) => {
      if (e instanceof ApiError) {
        setErrors(
          Object.fromEntries(
            Object.entries(e.errors).map(([k]) => [
              k,
              k === "email"
                ? t.emailError
                : k === "password_confirmation"
                  ? t.confirmError
                  : t.passwordError,
            ]),
          ),
        );
        setMessage(
          e.status === 401
            ? t.sessionExpired
            : kind === "login"
              ? t.invalidLogin
              : t.genericError,
        );
      } else setMessage(t.networkError);
    },
  });
  function label(key: string) {
    return key === "email"
      ? t.email
      : key === "current_password"
        ? t.currentPassword
        : key === "password_confirmation"
          ? kind === "password"
            ? t.confirmNew
            : t.confirmPassword
          : kind === "password"
            ? t.newPassword
            : t.password;
  }
  return (
    <Screen>
      <Title title={title} body={body} />
      {fields.map((key) => (
        <Field
          key={key}
          label={label(key)}
          value={values[key]}
          onChange={(v) => {
            setValues({ ...values, [key]: v });
            setErrors({ ...errors, [key]: "" });
          }}
          secure={key !== "email"}
          email={key === "email"}
          error={errors[key]}
        />
      ))}
      {!!message && (
        <Text
          accessibilityLiveRegion="polite"
          style={{
            color: mutation.isError
              ? theme.colors.error
              : theme.colors.onSurface,
          }}
        >
          {message}
        </Text>
      )}
      {kind === "register" && (
        <>
          <Text>{t.privacySignup}</Text>
          <Link
            href="/privacy"
            style={{ color: theme.colors.primary, paddingVertical: 16 }}
          >
            {t.privacy}
          </Link>
        </>
      )}
      <Action loading={mutation.isPending} onPress={() => mutation.mutate()}>
        {kind === "forgot"
          ? t.sendReset
          : kind === "password"
            ? t.changePassword
            : kind === "delete"
              ? t.deleteAccount
              : kind === "register"
                ? t.createAccount
                : t.login}
      </Action>
      {kind === "login" && (
        <Action mode="text" onPress={() => router.push("/forgot-password")}>
          {t.forgot}
        </Action>
      )}
      {kind === "delete" && (
        <Action mode="outlined" onPress={() => router.back()}>
          {t.cancel}
        </Action>
      )}
    </Screen>
  );
}
