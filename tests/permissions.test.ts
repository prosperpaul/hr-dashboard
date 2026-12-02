import { describe, it, expect } from "vitest";
import {
  canManageEmployees,
  canManageDepartments,
  canManageLeave,
  canManageAttendance,
  canManageReviews,
  canManageRecruitment,
  canManagePayroll,
  canManageUsers,
} from "@/lib/permissions";
import { visibleSections } from "@/lib/nav";

/*
  The access rules, written out as a table: for each permission, exactly
  which roles have it. If someone changes a rule by accident, this fails.
*/
const RULES: [string, (role?: string | null) => boolean, string[]][] = [
  ["manage employees", canManageEmployees, ["Admin", "HR"]],
  ["manage departments", canManageDepartments, ["Admin", "HR"]],
  ["manage leave", canManageLeave, ["Admin", "HR", "Manager"]],
  ["manage attendance", canManageAttendance, ["Admin", "HR", "Manager"]],
  ["manage reviews", canManageReviews, ["Admin", "HR", "Manager"]],
  ["manage recruitment", canManageRecruitment, ["Admin", "HR", "Manager"]],
  ["manage payroll", canManagePayroll, ["Admin", "HR"]],
  ["manage users", canManageUsers, ["Admin"]],
];

describe("permissions", () => {
  for (const [label, check, allowed] of RULES) {
    it(`only ${allowed.join(", ")} can ${label}`, () => {
      for (const role of ["Admin", "HR", "Manager", "Employee"]) {
        expect(check(role), `${role} → ${label}`).toBe(allowed.includes(role));
      }
    });
  }

  it("a missing or unknown role gets no permissions at all", () => {
    for (const [, check] of RULES) {
      for (const role of [undefined, null, "", "SuperAdmin", "admin"]) {
        expect(check(role)).toBe(false);
      }
    }
  });
});

describe("navigation", () => {
  const hrefs = (role: string) => visibleSections(role).flatMap((s) => s.items.map((i) => i.href));

  it("hides Recruitment and User accounts from Employees", () => {
    expect(hrefs("Employee")).not.toContain("/recruitment");
    expect(hrefs("Employee")).not.toContain("/users");
    // …but still shows their self-service pages
    expect(hrefs("Employee")).toEqual(expect.arrayContaining(["/leave", "/attendance", "/performance", "/payroll"]));
  });

  it("shows Recruitment to Managers but User accounts only to Admins", () => {
    expect(hrefs("Manager")).toContain("/recruitment");
    expect(hrefs("Manager")).not.toContain("/users");
    expect(hrefs("Admin")).toContain("/users");
  });
});
