"use server";

import { ActionError, toResult, type ActionResult } from "@/lib/action-result";
import { assertNotDemo } from "@/lib/demo-guard";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { canManageEmployees } from "@/lib/permissions";
import { employeeStatuses, type Employee, type EmployeeStatus } from "@/lib/sample-data";

// The fields needed to create/update an employee. Department is chosen by id
// (the foreign key); it may be null for an unassigned employee.
export type EmployeeInput = {
  name: string;
  email: string;
  role: string;
  departmentId: string | null;
  status: EmployeeStatus;
  startedAt: string;
  leaveAllowance: number;
};

/*
  Security gate. Server actions are public endpoints — anyone could call them
  directly, bypassing our UI. So we re-check permission on the server BEFORE
  every change. Hiding a button is UX; THIS is the actual protection.

  Throws if the caller isn't a logged-in Admin/HR. The thrown error surfaces
  to the client as a failed action (our UI already shows a friendly message).
*/
async function assertCanManageEmployees(): Promise<void> {
  const session = await auth();
  if (!canManageEmployees(session?.user?.role)) {
    throw new ActionError("Not authorized to manage employees.");
  }
}

// A DB row WITH its related department pulled in (via `include`). We convert
// this into the clean shape our components use, resolving the department name.
type EmployeeRecord = {
  id: string;
  name: string;
  email: string;
  role: string;
  departmentId: string | null;
  department: { name: string } | null;
  status: string;
  startedAt: string;
  leaveAllowance: number;
};

function toEmployee(rec: EmployeeRecord): Employee {
  return {
    id: rec.id,
    name: rec.name,
    email: rec.email,
    role: rec.role,
    departmentId: rec.departmentId,
    department: rec.department?.name ?? "Unassigned",
    status: rec.status as EmployeeStatus,
    startedAt: rec.startedAt,
    leaveAllowance: rec.leaveAllowance,
  };
}

/*
  Checks shared by createEmployee and updateEmployee, run BEFORE either
  touches the database:
    - status must be one of the three real statuses (mirrors the check
      bulkSetStatus already makes, just below).
    - a chosen department must still exist (mirrors bulkSetDepartment) —
      otherwise a stale form (the department was deleted in another tab)
      would fail with a raw, unfriendly foreign-key error instead.
*/
async function validateEmployeeInput(data: EmployeeInput): Promise<void> {
  if (!employeeStatuses.includes(data.status)) {
    throw new ActionError("Invalid status.");
  }
  if (data.departmentId) {
    const exists = await prisma.department.findUnique({ where: { id: data.departmentId }, select: { id: true } });
    if (!exists) throw new ActionError("That department no longer exists.");
  }
}

// CREATE — add a new employee to the database.
export async function createEmployee(data: EmployeeInput): Promise<ActionResult<Employee>> {
  return toResult(async () => {
    await assertCanManageEmployees();
    await validateEmployeeInput(data);
    try {
      const rec = await prisma.employee.create({
        data,
        include: { department: true }, // pull the related dept so we can show its name
      });
      revalidatePath("/employees"); // tell Next.js the page's data changed
      revalidatePath("/departments"); // headcounts may have changed too
      return toEmployee(rec);
    } catch (err) {
      // Email has a unique constraint — turn the raw DB error into the same
      // kind of friendly message department-actions.ts and user-actions.ts
      // already give for their own unique fields (name, email).
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new ActionError("An employee with that email already exists.");
      }
      throw err;
    }
  });
}

// UPDATE — change an existing employee.
export async function updateEmployee(id: string, data: EmployeeInput): Promise<ActionResult<Employee>> {
  return toResult(async () => {
    await assertCanManageEmployees();
    await validateEmployeeInput(data);
    try {
      const rec = await prisma.employee.update({
        where: { id },
        data,
        include: { department: true },
      });
      revalidatePath("/employees");
      revalidatePath("/departments");
      return toEmployee(rec);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new ActionError("An employee with that email already exists.");
      }
      throw err;
    }
  });
}

// DELETE — remove an employee.
export async function deleteEmployee(id: string): Promise<ActionResult<void>> {
  return toResult(async () => {
    await assertCanManageEmployees();
    await assertNotDemo();
    await prisma.employee.delete({ where: { id } });
    revalidatePath("/employees");
    revalidatePath("/departments");
  });
}

/*
  BULK actions for the selection bar on the Employees page.
  Each one checks permission ONCE, validates the input, and changes every
  selected employee in a single database statement — so a bulk change either
  fully happens or fails as a whole (no half-updated lists).
*/
function cleanIds(ids: string[]): string[] {
  const unique = [...new Set(ids.filter((id) => typeof id === "string" && id.length > 0))];
  if (unique.length === 0) throw new ActionError("No employees selected.");
  if (unique.length > 500) throw new ActionError("Please select 500 or fewer employees at a time.");
  return unique;
}

function revalidateEmployeePages() {
  revalidatePath("/employees");
  revalidatePath("/departments");
  revalidatePath("/", "layout"); // overview stats + notifications
}

// Move everyone selected into one department (null = unassigned).
export async function bulkSetDepartment(ids: string[], departmentId: string | null): Promise<ActionResult<number>> {
  return toResult(async () => {
    await assertCanManageEmployees();
    const list = cleanIds(ids);
    if (departmentId) {
      const exists = await prisma.department.findUnique({ where: { id: departmentId }, select: { id: true } });
      if (!exists) throw new ActionError("That department no longer exists.");
    }
    const { count } = await prisma.employee.updateMany({ where: { id: { in: list } }, data: { departmentId } });
    revalidateEmployeePages();
    return count;
  });
}

// Set the same status (Active / On Leave / Remote) for everyone selected.
export async function bulkSetStatus(ids: string[], status: EmployeeStatus): Promise<ActionResult<number>> {
  return toResult(async () => {
    await assertCanManageEmployees();
    const list = cleanIds(ids);
    if (!employeeStatuses.includes(status)) throw new ActionError("Invalid status.");
    const { count } = await prisma.employee.updateMany({ where: { id: { in: list } }, data: { status } });
    revalidateEmployeePages();
    return count;
  });
}

// Delete everyone selected (their leave, attendance, reviews and payslips go
// with them via the database's cascade rules; linked logins are kept but unlinked).
export async function bulkDeleteEmployees(ids: string[]): Promise<ActionResult<number>> {
  return toResult(async () => {
    await assertCanManageEmployees();
    await assertNotDemo();
    const list = cleanIds(ids);
    const { count } = await prisma.employee.deleteMany({ where: { id: { in: list } } });
    revalidateEmployeePages();
    return count;
  });
}
