import assert from "node:assert/strict";
import { test } from "node:test";
import {
  SETTING_FIELDS,
  settingsSchema,
} from "../src/lib/features/settings/schema";

test("settings accept blanks and reject unsafe links", () => {
  const blank = Object.fromEntries(SETTING_FIELDS.map(([key]) => [key, ""]));
  assert.ok(settingsSchema.safeParse(blank).success);
  assert.ok(
    !settingsSchema.safeParse({ ...blank, facebook: "javascript:alert(1)" })
      .success,
  );
  assert.ok(!settingsSchema.safeParse({ ...blank, email: "nope" }).success);
});
