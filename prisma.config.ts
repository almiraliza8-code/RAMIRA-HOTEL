import { loadEnvConfig } from "@next/env";
import { defineConfig } from "prisma/config";

loadEnvConfig(process.cwd());

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name}. Set it in .env.local or the environment.`);
  }
  return value;
}

function getDatabaseUrl(): string {
  const connectionUrl = new URL("mysql://localhost");
  connectionUrl.hostname = requiredEnv("DB_HOST");
  connectionUrl.port = process.env.DB_PORT || "3306";
  connectionUrl.username = requiredEnv("DB_USER");
  connectionUrl.password = process.env.DB_PASSWORD || "";
  connectionUrl.pathname = `/${encodeURIComponent(requiredEnv("DB_NAME"))}`;

  return connectionUrl.toString();
}

function getDatasourceUrl(): string | undefined {
  const hasDatabaseSettings =
    Boolean(process.env.DB_HOST) &&
    Boolean(process.env.DB_USER) &&
    Boolean(process.env.DB_NAME);

  if (!hasDatabaseSettings) {
    const databaseCommands = new Set(["db", "migrate", "studio"]);
    if (process.argv.some((argument) => databaseCommands.has(argument))) {
      requiredEnv("DB_HOST");
      requiredEnv("DB_USER");
      requiredEnv("DB_NAME");
    }
    return undefined;
  }

  return getDatabaseUrl();
}

const datasourceUrl = getDatasourceUrl();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  ...(datasourceUrl ? { datasource: { url: datasourceUrl } } : {}),
});
