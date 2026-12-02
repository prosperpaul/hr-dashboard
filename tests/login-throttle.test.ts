import { describe, it, expect, vi, beforeEach } from "vitest";

/*
  The login limit, with a fake database: we only control what the two
  "count" queries return and check the decision.
*/
const prisma = vi.hoisted(() => ({
  loginAttempt: { count: vi.fn(), create: vi.fn(), deleteMany: vi.fn() },
  $transaction: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ prisma }));

import { clientIp, isLoginBlocked } from "@/lib/login-throttle";

// The first count() is "this email from this IP", the second "this IP overall".
function failures(forEmail: number, forIp: number) {
  prisma.loginAttempt.count.mockResolvedValueOnce(forEmail).mockResolvedValueOnce(forIp);
}

describe("isLoginBlocked", () => {
  beforeEach(() => prisma.loginAttempt.count.mockReset());

  it("allows up to 4 recent failures for an email", async () => {
    failures(4, 4);
    expect(await isLoginBlocked("1.2.3.4", "a@b.com")).toBe(false);
  });

  it("blocks the 6th try after 5 failures for the same email", async () => {
    failures(5, 5);
    expect(await isLoginBlocked("1.2.3.4", "a@b.com")).toBe(true);
  });

  it("blocks an IP spraying many emails (30 failures overall)", async () => {
    failures(0, 30);
    expect(await isLoginBlocked("1.2.3.4", "new@b.com")).toBe(true);
  });
});

describe("clientIp", () => {
  const req = (headers: Record<string, string>) => new Request("http://x", { headers });

  it("uses the first address in x-forwarded-for (the real client)", () => {
    expect(clientIp(req({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
  });

  it("falls back to x-real-ip, then 'unknown'", () => {
    expect(clientIp(req({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(clientIp(req({}))).toBe("unknown");
    expect(clientIp(undefined)).toBe("unknown");
  });
});
