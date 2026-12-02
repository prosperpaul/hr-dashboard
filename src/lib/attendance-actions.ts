"use server";

import { ActionError, toResult, type ActionResult } from "@/lib/action-result";
import { isDemoSession } from "@/lib/demo-guard";
import { DEMO_DELETE_MESSAGE } from "@/lib/demo";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { canManageAttendance } from "@/lib/permissions";
import { todayISO, isLate } from "@/lib/attendance";

/*
  Figures out WHO is acting. Like leave, we resolve the linked employee fresh
  from the DB so clock-in/out always applies to the right person.
*/
async function getActor() {
  const session = await auth();
  if (!session?.user) throw new ActionError("You must be signed in.");
  const me = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { employeeId: true },
  });
  return {
    userId: session.user.id,
    canManage: canManageAttendance(session.user.role),
    employeeId: me?.employeeId ?? null,
  };
}

// Requires the caller to be linked to an employee, and returns that id.
async function requireLinkedEmployee(): Promise<string> {
  const actor = await getActor();
  if (!actor.employeeId) {
    throw new ActionError("Your account isn't linked to an employee record yet.");
  }
  return actor.employeeId;
}

// CLOCK IN — record today's start time for the current user (self-service).
export async function clockIn(): Promise<ActionResult<void>> {
  return toResult(async () => {
    const employeeId = await requireLinkedEmployee();
    const date = todayISO();
    const now = new Date().toISOString();

    const existing = await prisma.attendanceRecord.findUnique({
      where: { employeeId_date: { employeeId, date } },
    });
    if (existing?.clockIn) {
      throw new ActionError("You've already clocked in today.");
    }

    // Late if past the threshold; otherwise Present.
    const status = isLate(now) ? "Late" : "Present";

    if (existing) {
      await prisma.attendanceRecord.update({
        where: { id: existing.id },
        data: { clockIn: now, status },
      });
    } else {
      await prisma.attendanceRecord.create({
        data: { employeeId, date, clockIn: now, status },
      });
    }
    revalidatePath("/attendance");
  });
}

// CLOCK OUT — record today's end time for the current user (self-service).
export async function clockOut(): Promise<ActionResult<void>> {
  return toResult(async () => {
    const employeeId = await requireLinkedEmployee();
    const date = todayISO();

    const rec = await prisma.attendanceRecord.findUnique({
      where: { employeeId_date: { employeeId, date } },
    });
    if (!rec?.clockIn) throw new ActionError("You haven't clocked in today.");
    if (rec.clockOut) throw new ActionError("You've already clocked out today.");

    await prisma.attendanceRecord.update({
      where: { id: rec.id },
      data: { clockOut: new Date().toISOString() },
    });
    revalidatePath("/attendance");
  });
}

// DELETE — remove a record. Managers may delete any; a self-service user may
// only delete their own.
export async function deleteAttendance(id: string): Promise<ActionResult<void>> {
  return toResult(async () => {
    const actor = await getActor();
    // In the public demo, even managers may only delete their OWN records.
    const demo = await isDemoSession();
    if (!actor.canManage || demo) {
      const rec = await prisma.attendanceRecord.findUnique({
        where: { id },
        select: { employeeId: true },
      });
      if (!rec || rec.employeeId !== actor.employeeId) {
        throw new ActionError(demo ? DEMO_DELETE_MESSAGE : "You can only delete your own attendance.");
      }
    }
    await prisma.attendanceRecord.delete({ where: { id } });
    revalidatePath("/attendance");
  });
}
