"use server";

import { ActionError, toResult, type ActionResult } from "@/lib/action-result";
import { assertNotDemo } from "@/lib/demo-guard";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { canManagePayroll } from "@/lib/permissions";
import { computePayslip } from "@/lib/payroll";

async function assertCanManage(): Promise<void> {
  const session = await auth();
  if (!canManagePayroll(session?.user?.role)) {
    throw new ActionError("Not authorized to manage payroll.");
  }
}

// Set an employee's annual salary.
export async function setSalary(employeeId: string, salary: number): Promise<ActionResult<void>> {
  return toResult(async () => {
    await assertCanManage();
    if (!Number.isInteger(salary) || salary < 0) {
      throw new ActionError("Salary must be a whole number of 0 or more.");
    }
    await prisma.employee.update({ where: { id: employeeId }, data: { salary } });
    revalidatePath("/payroll");
  });
}

// Create a pay run for a period and generate a payslip for every employee
// who has a salary set. Amounts are snapshotted at generation time.
export async function createPayRun(period: string): Promise<ActionResult<void>> {
  return toResult(async () => {
    await assertCanManage();
    const p = period.trim();
    if (!p) throw new ActionError("Please enter a pay period (e.g. 2026-07).");

    // Check this FIRST, before creating anything — otherwise a run with no
    // payslips is left behind when this throws, and since the period is
    // unique, nobody can retry with the same period without first finding
    // and deleting that orphaned row.
    const employees = await prisma.employee.findMany({
      where: { salary: { gt: 0 } },
      select: { id: true, salary: true },
    });
    if (employees.length === 0) {
      throw new ActionError("No employees have a salary set yet. Set salaries first.");
    }

    try {
      // Create the run AND its payslips together, as one all-or-nothing unit.
      // If the payslip insert ever fails, Prisma rolls the run creation back
      // too, instead of leaving a run with zero payslips sitting in the DB.
      await prisma.$transaction(async (tx) => {
        const run = await tx.payRun.create({ data: { period: p, status: "Draft" } });
        await tx.payslip.createMany({
          data: employees.map((e) => {
            const { gross, deductions, net } = computePayslip(e.salary);
            return { payRunId: run.id, employeeId: e.id, gross, deductions, net };
          }),
        });
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new ActionError(`A pay run already exists for ${p}.`);
      }
      throw err;
    }
    revalidatePath("/payroll");
  });
}

// Lock a run so it's final.
export async function finalizePayRun(id: string): Promise<ActionResult<void>> {
  return toResult(async () => {
    await assertCanManage();
    await prisma.payRun.update({ where: { id }, data: { status: "Finalized" } });
    revalidatePath("/payroll");
  });
}

// Delete a run (and its payslips, via cascade).
export async function deletePayRun(id: string): Promise<ActionResult<void>> {
  return toResult(async () => {
    await assertCanManage();
    await assertNotDemo();
    await prisma.payRun.delete({ where: { id } });
    revalidatePath("/payroll");
  });
}
