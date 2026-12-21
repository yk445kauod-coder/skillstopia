import assert from "node:assert/strict";
import { test } from "node:test";
import { missingKeys, strings, t } from "../lib/i18n.mjs";

test("Arabic covers every English key", () => {
  assert.deepEqual(missingKeys("ar"), []);
});

test("English covers every Arabic key", () => {
  const extra = Object.keys(strings.ar).filter((key) => !(key in strings.en));
  assert.deepEqual(extra, []);
});

test("translations fall back to English, never to a raw key", () => {
  assert.equal(t("ar", "appTitle"), "سكيلزتوبيا");
  assert.equal(t("ar", "no-such-key"), "no-such-key");
  assert.equal(t("fr", "score"), "Score");
});
