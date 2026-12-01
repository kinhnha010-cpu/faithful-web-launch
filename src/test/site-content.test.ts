import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchOriginal } from "@/lib/site-content";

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