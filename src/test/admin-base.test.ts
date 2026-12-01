import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { extractBase } from "@/lib/site-content";

describe("Compact admin data", () => {
  it("preserves every dataset and field from the original page", () => {
    const original = readFileSync("public/thinh-gia.html", "utf8");
    const compact = JSON.parse(readFileSync("public/thinh-gia-admin-base.json", "utf8"));
    expect(compact).toEqual(extractBase(original));
  });
});