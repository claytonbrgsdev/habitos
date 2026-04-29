import dotenv from "dotenv";
import { defineConfig } from "prisma/config";

// In development, load .env.local on top of .env
if (process.env.NODE_ENV !== "production") {
  dotenv.config({ path: ".env" });
  dotenv.config({ path: ".env.local", override: true });
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
});
