import { auth } from "@/auth";
import { ActionError } from "@/lib/action-result";
import { isDemoUser, DEMO_DELETE_MESSAGE } from "@/lib/demo";

/*
  Server-side demo protection for DELETE actions.

  The public demo shares four logins with every visitor. Without this, one
  visitor could delete every employee and the next one (say, a recruiter)
  would find an empty app until the nightly reset. So the shared demo
  accounts can add, edit and approve, but not delete company data.

  Called at the start of each delete action, after the permission check.
  Off entirely when demo mode is off (isDemoUser is then always false).
*/
export async function isDemoSession(): Promise<boolean> {
  const session = await auth();
  return isDemoUser(session?.user?.email);
}

export async function assertNotDemo(): Promise<void> {
  if (await isDemoSession()) throw new ActionError(DEMO_DELETE_MESSAGE);
}
