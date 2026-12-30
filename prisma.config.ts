import { defineConfig, env } from "prisma/config";

// Prisma 7 config: schema location + Migrate datasource URL (no longer in
// prisma/schema.prisma). Runtime client in lib/db.ts still needs a driver
// adapter in Phase 1 (e.g. @prisma/adapter-pg) before queries run.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
