"use server";

import { ActionError, toResult, type ActionResult } from "@/lib/action-result";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { isDemoUser, DEMO_LOCKED_MESSAGE } from "@/lib/demo";

// Returns the current user's id, or throws if not signed in.
// Shared demo accounts can't change their own name/password (so one visitor
// can't lock the next one out of the public demo).
async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) throw new ActionError("You must be signed in.");
  if (isDemoUser(session.user.email)) throw new ActionError(DEMO_LOCKED_MESSAGE);
  return session.user.id;
}

// Update the signed-in user's own display name.
// (The name shown in the sidebar/greeting refreshes on next sign-in, since it
//  lives in the session token.)
export async function updateMyName(name: string): Promise<ActionResult<void>> {
  return toResult(async () => {
    const id = await requireUserId();
    const trimmed = name.trim();
    if (trimmed.length < 2) throw new ActionError("Name must be at least 2 characters.");
    await prisma.user.update({ where: { id }, data: { name: trimmed } });
    revalidatePath("/settings");
  });
}

// Change the signed-in user's own password (must confirm the current one).
export async function changeMyPassword(
  currentPassword: string,
  newPassword: string,
): Promise<ActionResult<void>> {
  return toResult(async () => {
    const id = await requireUserId();

    const user = await prisma.user.findUnique({ where: { id }, select: { passwordHash: true } });
    if (!user) throw new ActionError("Account not found.");

    // Verify the current password before allowing a change.
    const ok = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!ok) throw new ActionError("Your current password is incorrect.");

    if (newPassword.length < 8) throw new ActionError("New password must be at least 8 characters.");
    if (newPassword === currentPassword) throw new ActionError("New password must be different.");

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({ where: { id }, data: { passwordHash } });
  });
}
