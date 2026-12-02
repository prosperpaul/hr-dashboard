import { describe, it, expect, vi, beforeEach } from "vitest";

/*
  Server actions are the app's real security layer: anyone can call them
  directly, bypassing the UI. These tests call them with a FAKE session (who
  is logged in) and a FAKE database, and check two things:
    1. the action refuses what it should, with the right message;
    2. when it refuses, the database is never written to.
*/

// Demo mode is read when lib/demo.ts loads, so switch it on before any import.
vi.hoisted(() => {
  process.env.NEXT_PUBLIC_DEMO_MODE = "true";
});

const { auth, prisma } = vi.hoisted(() => ({
  auth: vi.fn(),
  prisma: {
    user: { findUnique: vi.fn(), create: vi.fn() },
    department: { create: vi.fn() },
    employee: { delete: vi.fn(), findMany: vi.fn() },
    leaveRequest: { findUnique: vi.fn(), delete: vi.fn() },
    $transaction: vi.fn(),
  },
}));
vi.mock("@/auth", () => ({ auth }));
vi.mock("@/lib/prisma", () => ({ prisma }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createDepartment } from "@/lib/department-actions";
import { deleteEmployee } from "@/lib/employee-actions";
import { deleteLeaveRequest } from "@/lib/leave-actions";
import { createUser } from "@/lib/user-actions";
import { createPayRun } from "@/lib/payroll-actions";
import { DEMO_DELETE_MESSAGE } from "@/lib/demo";

// Pretend this person is logged in.
function signedInAs(role: string, email = `${role.toLowerCase()}@company.com`) {
  auth.mockResolvedValue({ user: { id: `user-${role}`, email, role } });
}

beforeEach(() => vi.clearAllMocks());

describe("role checks", () => {
  it("an Employee can't create a department", async () => {
    signedInAs("Employee");
    const result = await createDepartment({ name: "Sneaky", description: "" });
    expect(result).toEqual({ ok: false, error: "Not authorized to manage departments." });
    expect(prisma.department.create).not.toHaveBeenCalled();
  });

  it("an Employee can't cancel someone else's leave request", async () => {
    signedInAs("Employee");
    prisma.user.findUnique.mockResolvedValue({ employeeId: "emp-me" });
    prisma.leaveRequest.findUnique.mockResolvedValue({ employeeId: "emp-someone-else" });
    const result = await deleteLeaveRequest("leave-1");
    expect(result).toEqual({ ok: false, error: "You can only cancel your own leave requests." });
    expect(prisma.leaveRequest.delete).not.toHaveBeenCalled();
  });

  it("an Employee CAN cancel their own leave request", async () => {
    signedInAs("Employee");
    prisma.user.findUnique.mockResolvedValue({ employeeId: "emp-me" });
    prisma.leaveRequest.findUnique.mockResolvedValue({ employeeId: "emp-me" });
    expect(await deleteLeaveRequest("leave-1")).toEqual({ ok: true, data: undefined });
    expect(prisma.leaveRequest.delete).toHaveBeenCalledWith({ where: { id: "leave-1" } });
  });
});

describe("input validation", () => {
  it("rejects a role that isn't one of the four real roles", async () => {
    signedInAs("Admin");
    const result = await createUser({ name: "X", email: "x@company.com", role: "SuperAdmin", password: "longenough" });
    expect(result).toEqual({ ok: false, error: "Please choose a valid role." });
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it("doesn't create a pay run when nobody has a salary", async () => {
    signedInAs("Admin");
    prisma.employee.findMany.mockResolvedValue([]);
    const result = await createPayRun("2026-12");
    expect(result).toEqual({ ok: false, error: "No employees have a salary set yet. Set salaries first." });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});

describe("public demo protection", () => {
  it("a shared demo HR account can't delete employees", async () => {
    signedInAs("HR", "hr@hrdashboard.com");
    expect(await deleteEmployee("emp-1")).toEqual({ ok: false, error: DEMO_DELETE_MESSAGE });
    expect(prisma.employee.delete).not.toHaveBeenCalled();
  });

  it("a real (non-demo) HR account can", async () => {
    signedInAs("HR", "hana@realcompany.com");
    expect(await deleteEmployee("emp-1")).toEqual({ ok: true, data: undefined });
    expect(prisma.employee.delete).toHaveBeenCalledWith({ where: { id: "emp-1" } });
  });

  it("a demo Manager can't cancel other people's leave, only their own", async () => {
    signedInAs("Manager", "manager@hrdashboard.com");
    prisma.user.findUnique.mockResolvedValue({ employeeId: "emp-me" });
    prisma.leaveRequest.findUnique.mockResolvedValue({ employeeId: "emp-someone-else" });
    expect(await deleteLeaveRequest("leave-1")).toEqual({ ok: false, error: DEMO_DELETE_MESSAGE });

    prisma.leaveRequest.findUnique.mockResolvedValue({ employeeId: "emp-me" });
    expect(await deleteLeaveRequest("leave-2")).toEqual({ ok: true, data: undefined });
  });
});
