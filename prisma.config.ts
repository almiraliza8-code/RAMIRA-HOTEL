
import { loadEnvConfig } from "@next/env";
import { defineConfig } from "prisma/config";

loadEnvConfig(process.cwd());

function getDatasourceUrl(): string | undefined {
  const databaseUrl = process.env.DATABASE_URL;

  const databaseCommands = new Set(["db", "migrate", "studio"]);
  const isDatabaseCommand = process.argv.some((argument) =>
    databaseCommands.has(argument)
  );

  if (!databaseUrl) {
    if (isDatabaseCommand) {
      throw new Error(
        "Missing DATABASE_URL. Set it in .env.local or the environment."
      );
    }

    return undefined;
  }

  const connectionUrl = new URL(databaseUrl);

  if (!["mysql:", "mariadb:"].includes(connectionUrl.protocol)) {
    throw new Error("DATABASE_URL must use mysql:// or mariadb://");
  }

  return connectionUrl.toString();
}

const datasourceUrl = getDatasourceUrl();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  ...(datasourceUrl ? { datasource: { url: datasourceUrl } } : {}),
});
