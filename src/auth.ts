import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { clientIp, isLoginBlocked, recordFailedLogin, clearFailedLogins } from "@/lib/login-throttle";
import { authConfig } from "./auth.config";

/*
  Thrown when an IP has failed too many logins recently. Auth.js passes the
  `code` through to our login action (src/lib/auth-actions.ts), which shows a
  "too many attempts" message instead of the usual "invalid email or password".
  The code says nothing about WHICH part was wrong, so it reveals nothing.
*/
export class TooManyAttempts extends CredentialsSignin {
  code = "rate_limited";
}

/*
  The FULL Auth.js config. It reuses the lightweight base (auth.config.ts) and
  adds the Credentials provider, which needs Prisma + bcrypt to verify
  passwords. This heavy code only runs during LOGIN and on the /api/auth
  endpoints — NOT on every page navigation (the proxy uses the light config).

  Exports:
    - handlers : the GET/POST endpoints (wired up in the API route)
    - signIn   : call from a server action to log a user in
    - signOut  : call to log a user out
    - auth     : read the current session on the server (pages, actions)
*/
export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,

  callbacks: {
    ...authConfig.callbacks,

    /*
      Same base behaviour as the lightweight config (copy id + role onto the
      token at sign-in), PLUS one thing the light config can't do because it
      has no Prisma: on every call AFTER sign-in, re-read the role from the
      DATABASE and overwrite whatever the token already says.

      Why this matters: a JWT session is normally "trust what's in the
      cookie" — so if an Admin demotes someone, or deletes their account,
      that person's existing browser session would otherwise keep acting on
      the OLD role until the cookie expires on its own. This closes that
      gap the same way the rest of the app already closes it for
      `employeeId` (every server action re-fetches that fresh from the DB
      too — see leave-actions.ts) — never trust a role that was only ever
      true at login time.

      This only runs here, in the FULL config used by pages/server actions
      (which already touch Prisma for the page's own data), not in
      auth.config.ts's lightweight copy used by proxy.ts on every request —
      proxy never reads `role`, so it stays fast and DB-free as intended.
    */
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role;
        return token; // just signed in — what we set IS the current role
      }
      if (token.id) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id as string },
          select: { role: true },
        });
        // undefined if the account was deleted — every canManage*() check
        // in lib/permissions.ts does a strict `=== "Admin"` etc. comparison,
        // so an undefined role simply fails all of them.
        token.role = dbUser?.role;
      }
      return token;
    },
  },

  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },

      /*
        The heart of login. Return a user object => success. Return null =>
        failure (Auth.js turns that into a generic "invalid credentials" error,
        so we never reveal WHICH part was wrong).
      */
      async authorize(credentials, request) {
        // Normalize the email (trim + lowercase) so a stray space or an
        // auto-capitalized first letter still matches the stored account.
        const email = (credentials?.email as string | undefined)?.trim().toLowerCase();
        const password = credentials?.password as string | undefined;

        if (!email || !password) return null;

        // Too many recent failures from this IP? Refuse BEFORE checking the
        // password, so a blocked attacker learns nothing from further tries.
        const ip = clientIp(request);
        if (await isLoginBlocked(ip, email)) throw new TooManyAttempts();

        const user = await prisma.user.findUnique({ where: { email } });
        // Unknown email and wrong password are recorded the same way, so the
        // limit also covers guessing which emails have accounts.
        const passwordMatches = user ? await bcrypt.compare(password, user.passwordHash) : false;
        if (!user || !passwordMatches) {
          await recordFailedLogin(ip, email);
          return null;
        }

        await clearFailedLogins(ip, email);

        // Return only the safe fields (NEVER the password hash).
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],
});
