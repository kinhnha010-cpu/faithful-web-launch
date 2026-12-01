import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildHtml, extractBase, fetchOriginal } from "@/lib/site-content";

afterEach(() => { vi.unstubAllGlobals(); });

describe("Original page loading", () => {
  it("rejects failed responses, retries, and shares a successful download", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: false, text: vi.fn().mockResolvedValue("error page") })
      .mockResolvedValueOnce({ ok: true, text: vi.fn().mockResolvedValue("original content") });
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchOriginal()).rejects.toThrow();
    const retry = fetchOriginal();
    expect(fetchOriginal()).toBe(retry);
    await expect(retry).resolves.toBe("original content");
    await expect(fetchOriginal()).resolves.toBe("original content");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("Member list columns", () => {
  const original = readFileSync("public/thinh-gia.html", "utf8");
  const built = buildHtml(original, extractBase(original));

  it("renames both season member columns to just Chức vụ", () => {
    // The page carries the header in both season tables, and the runtime map renames it.
    expect(original.match(/<th>Chức vụ \/ thông tin<\/th>/g)).toHaveLength(2);
    const mapJson = built.match(/var M=(\{[\s\S]*?\}),R=\{\}/)?.[1];
    expect(mapJson).toBeTruthy();
    expect(JSON.parse(mapJson!)["Chức vụ / thông tin"]).toBe("Chức vụ");
  });
});