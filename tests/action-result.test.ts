import { describe, it, expect } from "vitest";
import { ActionError, toResult } from "@/lib/action-result";
import { unwrap } from "@/lib/unwrap";

describe("toResult (server side)", () => {
  it("wraps a successful value", async () => {
    await expect(toResult(async () => 42)).resolves.toEqual({ ok: true, data: 42 });
  });

  it("turns an ActionError into a returned, showable message", async () => {
    const result = await toResult(async () => {
      throw new ActionError("That department no longer exists.");
    });
    expect(result).toEqual({ ok: false, error: "That department no longer exists." });
  });

  it("re-throws any other error, so its details are never sent to the browser", async () => {
    const dbError = new Error("connection to db.internal:5432 failed");
    await expect(toResult(async () => Promise.reject(dbError))).rejects.toBe(dbError);
  });
});

describe("unwrap (browser side)", () => {
  it("returns the data on success", async () => {
    await expect(unwrap(Promise.resolve({ ok: true as const, data: "saved" }))).resolves.toBe("saved");
  });

  it("throws an Error carrying the friendly message on failure", async () => {
    await expect(unwrap(Promise.resolve({ ok: false as const, error: "Nope." }))).rejects.toThrow("Nope.");
  });
});
