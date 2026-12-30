import { defineConfig, env } from "prisma/config";

// Prisma 7 config: schema location + local CLI datasource URL (no longer in
// prisma/schema.prisma). Database is Cloudflare D1 (SQLite): local dev/CLI
// uses DATABASE_URL="file:./local.db"; production runtime (Phase 1) binds
// D1 via @prisma/adapter-d1 in lib/db.ts — no postgres/Hyperdrive.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
