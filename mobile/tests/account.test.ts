import assert from "node:assert/strict";
import { test } from "node:test";
import { accountStage, User } from "../src/api";
import { validate } from "../src/forms";
const user: User = {
  id: 1,
  email: "a@b.com",
  name: "A",
  goal: null,
  email_verified_at: null,
  onboarding_completed_at: null,
};
test("account routing gates verification and onboarding", () => {
  assert.equal(accountStage(null), "guest");
  assert.equal(accountStage(user), "verify");
  assert.equal(
    accountStage({ ...user, email_verified_at: "today" }),
    "onboarding",
  );
  assert.equal(
    accountStage({
      ...user,
      email_verified_at: "today",
      onboarding_completed_at: "today",
    }),
    "ready",
  );
});
test("registration gives actionable field errors", () => {
  const e = validate(
    { email: "bad", password: "short", password_confirmation: "different" },
    "register",
  );
  assert.deepEqual(Object.keys(e).sort(), [
    "email",
    "password",
    "password_confirmation",
  ]);
  assert.deepEqual(
    validate(
      {
        email: "person@example.com",
        password: "long-password",
        password_confirmation: "long-password",
      },
      "register",
    ),
    {},
  );
});
test("profile requires a supported goal and a useful name", () => {
  assert.ok(validate({ name: " ", goal: "invalid" }, "profile").goal);
  for (const goal of ["management", "prevention"])
    assert.deepEqual(validate({ name: "Ali", goal }, "profile"), {});
});

import { ApiError, request } from "../src/api";
test("API preserves structured field errors and handles no-content responses", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          message: "Validation failed",
          errors: { email: ["Already registered"] },
        }),
        { status: 422 },
      );
    await assert.rejects(
      request("register", { method: "POST", body: {} }),
      (e) =>
        e instanceof ApiError &&
        e.status === 422 &&
        e.errors.email[0] === "Already registered",
    );
    globalThis.fetch = async () => new Response(null, { status: 204 });
    assert.equal(
      await request("logout", { method: "POST", token: "test" }),
      undefined,
    );
  } finally {
    globalThis.fetch = original;
  }
});
test("transport failures stay distinguishable from rejected sessions", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => {
      throw new TypeError("Network unavailable");
    };
    await assert.rejects(
      request("me"),
      (e) => e instanceof TypeError && !(e instanceof ApiError),
    );
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: "Unauthenticated" }), {
        status: 401,
      });
    await assert.rejects(
      request("me"),
      (e) => e instanceof ApiError && e.status === 401,
    );
  } finally {
    globalThis.fetch = original;
  }
});
