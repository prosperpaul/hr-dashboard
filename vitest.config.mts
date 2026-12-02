import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

/*
  Test runner config (Vitest). Tests live in /tests and run in plain Node —
  no browser, no database: server actions are tested with a fake Prisma and a
  fake session, so the whole suite runs in seconds and never touches Supabase.
  Run them with:  pnpm test
*/
export default defineConfig({
  resolve: {
    // Same "@/…" shortcut the app uses (see tsconfig.json "paths").
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
