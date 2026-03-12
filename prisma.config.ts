import { defineConfig, env } from "@prisma/config";
import "dotenv/config"; // Ensure this is at the very top

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    // The env() helper looks at process.env
    url: env("DATABASE_URL"),
  },
});