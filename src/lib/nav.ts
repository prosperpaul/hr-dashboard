import {
  LayoutDashboard,
  Users,
  Building2,
  CalendarDays,
  Clock,
  UserPlus,
  TrendingUp,
  Wallet,
  Settings,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { canManageRecruitment, canManageUsers } from "@/lib/permissions";

/*
  ONE place that lists every page in the app. Both navigations read it:
  • the desktop sidebar (lg and up) shows every section;
  • the phone bottom tab bar shows the items marked `tab`, and everything
    else goes into its "More" sheet.
  So adding a page here makes it appear in both automatically.

  Each item has: a label, the URL, an icon, and optional flags:
  `requires` hides it from roles that would just hit an access-denied page
  (it reads the SAME permission check the page itself enforces, so a nav
  link can never promise access the server won't grant), `soon` marks
  unbuilt features, `tab` + `tabLabel` put it on the phone tab bar (with a
  shorter name).
*/
export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  soon?: boolean;
  requires?: (role?: string | null) => boolean;
  tab?: boolean;
  tabLabel?: string;
};

export type NavSection = {
  heading: string;
  items: NavItem[];
};

export const navSections: NavSection[] = [
  {
    heading: "Main",
    items: [
      { label: "Overview", href: "/", icon: LayoutDashboard, tab: true, tabLabel: "Home" },
      { label: "Employees", href: "/employees", icon: Users, tab: true, tabLabel: "People" },
      { label: "Departments", href: "/departments", icon: Building2 },
    ],
  },
  {
    heading: "Operations",
    items: [
      { label: "Leave", href: "/leave", icon: CalendarDays, tab: true },
      { label: "Attendance", href: "/attendance", icon: Clock },
      // Candidate data is sensitive — Admin/HR/Manager only (mirrors the
      // page's own gate). A plain Employee never sees this link, so they
      // never land on an access-denied screen.
      { label: "Recruitment", href: "/recruitment", icon: UserPlus, requires: canManageRecruitment },
      { label: "Performance", href: "/performance", icon: TrendingUp },
      { label: "Payroll", href: "/payroll", icon: Wallet },
    ],
  },
  {
    heading: "System",
    items: [
      { label: "User accounts", href: "/users", icon: ShieldCheck, requires: canManageUsers },
      { label: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

/** The sections a given role may see (links they can't use removed, empty sections dropped). */
export function visibleSections(role?: string | null): NavSection[] {
  return navSections
    .map((s) => ({ ...s, items: s.items.filter((i) => !i.requires || i.requires(role)) }))
    .filter((s) => s.items.length > 0);
}

/** Items pinned to the phone tab bar, in order. */
export const tabItems: NavItem[] = navSections.flatMap((s) => s.items).filter((i) => i.tab);

/**
 * Is this link the page you're on? "/" must match exactly; every other link
 * also counts for its sub-pages, so /employees/abc keeps "People" lit.
 */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}
