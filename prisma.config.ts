import "dotenv/config";
import { defineConfig } from "prisma/config";

const databaseUrl = process.env.DATABASE_URL?.trim();
const directUrl = process.env.DIRECT_URL?.trim();

export default defineConfig({
  schema: "backend/prisma/schema.prisma",
  migrations: {
    path: "backend/prisma/migrations",
    seed: "tsx backend/prisma/seed.ts",
  },
  ...(databaseUrl
    ? {
        engine: "classic" as const,
        datasource: {
          url: databaseUrl,
          ...(directUrl ? { directUrl } : {}),
        },
      }
    : {}),
});
