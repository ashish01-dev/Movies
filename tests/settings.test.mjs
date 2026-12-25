import assert from "node:assert/strict";
import { test } from "node:test";
import { qualityLabel } from "../lib/player-quality.ts";
import { isWinterWindow } from "../lib/seasonal.ts";

test("quality choices map to player bridge labels", () => {
  assert.equal(qualityLabel("2160p – 4K"), "2160p");
  assert.equal(qualityLabel("1440p"), "1440p");
  assert.equal(qualityLabel("1080p"), "1080p");
  assert.equal(qualityLabel("720p"), "720p");
  assert.equal(qualityLabel("480p"), "480p");
  assert.equal(qualityLabel("Auto"), "Auto");
});

test("winter window includes December 1 to January 6 only", () => {
  assert.equal(isWinterWindow(new Date(2026, 11, 1)), true);
  assert.equal(isWinterWindow(new Date(2026, 11, 31)), true);
  assert.equal(isWinterWindow(new Date(2027, 0, 6)), true);
  assert.equal(isWinterWindow(new Date(2027, 0, 7)), false);
  assert.equal(isWinterWindow(new Date(2026, 10, 30)), false);
});
