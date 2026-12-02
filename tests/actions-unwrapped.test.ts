import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

/*
  Guard for the error-message fix (see src/lib/action-result.ts).

  Server actions now RETURN their errors instead of throwing them. If a
  component called one without unwrap(), a failure would be silently ignored
  — the UI would carry on as if it had worked. This test reads every
  component and page and fails if it finds a server action called without
  unwrap(...) around it.
*/

const ROOT = path.resolve(__dirname, "..", "src");
const IMPORT_RE = /import\s*(type\s*)?\{([^}]*)\}\s*from\s*"@\/lib\/([a-z-]+-actions)";?/g;

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? tsxFiles(full) : full.endsWith(".tsx") ? [full] : [];
  });
}

describe("server action calls", () => {
  it("are always wrapped in unwrap()", () => {
    const problems: string[] = [];
    for (const file of tsxFiles(ROOT)) {
      const src = readFileSync(file, "utf8");
      for (const m of src.matchAll(IMPORT_RE)) {
        // auth-actions are form actions (login/logout) that don't use this pattern.
        if (m[1] || m[3] === "auth-actions") continue;
        const names = m[2].split(",").map((s) => s.trim()).filter((s) => s && !s.startsWith("type "));
        for (const name of names) {
          for (const call of src.matchAll(new RegExp(`(?<![\\w.])${name}\\(`, "g"))) {
            if (src.slice(Math.max(0, call.index! - 7), call.index) !== "unwrap(") {
              const line = src.slice(0, call.index).split("\n").length;
              problems.push(`${path.relative(ROOT, file)}:${line} calls ${name}() without unwrap()`);
            }
          }
        }
      }
    }
    expect(problems).toEqual([]);
  });
});
