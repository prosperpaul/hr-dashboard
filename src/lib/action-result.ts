/*
  How server actions report "expected" errors back to the browser.

  THE PROBLEM: in a production build, Next.js does not send the message of an
  error THROWN inside a server action to the browser — only a meaningless code
  (a "digest"). That's deliberate: a crash could contain secrets (a database
  error, a file path). But it also meant every friendly message we threw, like
  "An employee with that email already exists", reached users as a generic
  "An error occurred" on the live site. (In development the messages did show,
  which is why it went unnoticed.)

  THE FIX (the one the Next.js docs recommend): RETURN expected errors as a
  value instead of throwing them.
    • Inside actions we still write `throw new ActionError("friendly text")` —
      it reads naturally and stops the action right there.
    • Every exported action wraps its body in `toResult(...)`, which turns an
      ActionError into `{ ok: false, error: "friendly text" }`.
    • Anything else (a real crash, a Prisma error) is re-thrown untouched, so
      Next still hides its details in production. Only messages we wrote on
      purpose ever reach the browser.
    • In the browser, `unwrap()` (lib/unwrap.ts) turns `{ ok: false }` back into
      a normal thrown Error — in the browser, where its message survives — so
      the components' existing try/catch blocks keep working unchanged.

  This file has no "use server" so it can export a class (a "use server" file
  may only export async functions).
*/

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

// An error whose message is written for the user and safe to show them.
export class ActionError extends Error {}

export async function toResult<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (err) {
    if (err instanceof ActionError) return { ok: false, error: err.message };
    throw err; // unexpected: let Next handle it (and hide its details)
  }
}
