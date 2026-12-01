import { prisma } from "@/lib/prisma";

/*
  Login throttling — slows down password guessing.

  Without this, someone could try thousands of passwords against an email,
  as fast as the server answers. We record every FAILED login and, within a
  15-minute window, block further attempts when there are:

    • 5 failures for the same email from the same IP  → stops guessing one
      person's password;
    • 30 failures from the same IP, across any emails → stops "spraying"
      one common password over many accounts.

  Why per-IP and not just per-email? If we locked an EMAIL after 5 failures,
  anyone could lock any user out (including the shared demo accounts) just
  by typing wrong passwords for them. Tying the count to the attacker's IP
  means only the attacker gets blocked.

  Failures are stored in the database (the LoginAttempt table), not in
  memory: on Vercel each request can run on a different server instance,
  so an in-memory counter wouldn't be shared between them.
*/

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_FAILURES_PER_EMAIL = 5; // per IP + email
const MAX_FAILURES_PER_IP = 30; // per IP, any email
const KEEP_MS = 24 * 60 * 60 * 1000; // old rows are deleted after a day

/*
  The visitor's IP address. On Vercel, the platform itself sets
  x-forwarded-for to the real client IP (overwriting anything the browser
  sent), so it can't be faked. If this app is ever hosted elsewhere, check
  that the host does the same — otherwise an attacker could send a different
  made-up IP with each request to dodge the limit.
*/
export function clientIp(request?: Request): string {
  const forwarded = request?.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request?.headers.get("x-real-ip") || "unknown";
}

// Has this IP failed too often recently (for this email, or overall)?
export async function isLoginBlocked(ip: string, email: string): Promise<boolean> {
  const since = new Date(Date.now() - WINDOW_MS);
  const [forEmail, forIp] = await Promise.all([
    prisma.loginAttempt.count({ where: { ip, email, createdAt: { gte: since } } }),
    prisma.loginAttempt.count({ where: { ip, createdAt: { gte: since } } }),
  ]);
  return forEmail >= MAX_FAILURES_PER_EMAIL || forIp >= MAX_FAILURES_PER_IP;
}

// Remember one failed attempt (and tidy away rows older than a day).
export async function recordFailedLogin(ip: string, email: string): Promise<void> {
  await prisma.$transaction([
    prisma.loginAttempt.create({ data: { ip, email } }),
    prisma.loginAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - KEEP_MS) } } }),
  ]);
}

// A successful login wipes that email's failures from this IP, so a few
// earlier typos don't count against the person next time.
export async function clearFailedLogins(ip: string, email: string): Promise<void> {
  await prisma.loginAttempt.deleteMany({ where: { ip, email } });
}
