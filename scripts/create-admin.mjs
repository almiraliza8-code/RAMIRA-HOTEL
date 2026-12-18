
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client";
import { createRequire } from "node:module";
import { createInterface } from "node:readline";
import argon2 from "argon2";
import { z } from "zod";

const require = createRequire(import.meta.url);
const { loadEnvConfig } = require("@next/env");

loadEnvConfig(process.cwd());

const accountSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  username: z.string().trim().toLowerCase().min(3).max(50)
    .regex(/^[a-z0-9._-]+$/),
  email: z.string().trim().toLowerCase().email().max(100),
});

const staffRoleSchema = z.enum(["admin", "manager", "petugas"]);

const databaseConfigSchema = z.object({
  host: z.string().trim().min(1, "DB_HOST belum diisi."),
  port: z.preprocess(
    (value) => (value === undefined || value === "" ? 3306 : value),
    z.coerce.number().int().min(1).max(65535)
  ),
  user: z.string().trim().min(1, "DB_USER belum diisi."),
  password: z.string().optional().default(""),
  database: z.string().trim().min(1, "DB_NAME belum diisi."),
});

function createPrismaClient() {
  const parsedConfig = databaseConfigSchema.safeParse({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  if (!parsedConfig.success) {
    throw new Error(
      `Konfigurasi database tidak valid: ${
        parsedConfig.error.issues[0]?.message ?? "Periksa pengaturan DB_*."
      }`
    );
  }

  const adapter = new PrismaMariaDb(parsedConfig.data);
  return new PrismaClient({ adapter });
}

function ask(terminal, question) {
  return new Promise((resolve) => terminal.question(question, resolve));
}

function askHidden(question) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY || !process.stdout.isTTY) {
      reject(new Error("Jalankan melalui terminal interaktif."));
      return;
    }

    let value = "";
    const input = process.stdin;

    process.stdout.write(question);
    input.setRawMode(true);
    input.resume();

    function finish(error) {
      input.setRawMode(false);
      input.pause();
      input.removeListener("data", onData);
      process.stdout.write("\n");

      if (error) reject(error);
      else resolve(value);
    }

    function onData(chunk) {
      for (const character of chunk.toString("utf8")) {
        if (character === "\u0003") {
          finish(new Error("Dibatalkan."));
          return;
        }

        if (character === "\r" || character === "\n") {
          finish();
          return;
        }

        if (character === "\u007f" || character === "\b") {
          value = value.slice(0, -1);
        } else if (character >= " " && character !== "\u001b") {
          value += character;
        }
      }
    }

    input.on("data", onData);
  });
}

async function main() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error("Jalankan melalui terminal interaktif.");
  }

  const roleResult = staffRoleSchema.safeParse(
    process.argv[2] ?? "admin"
  );

  if (!roleResult.success) {
    throw new Error("Role tidak valid.");
  }

  const role = roleResult.data;

  const terminal = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  let account;

  try {
    account = accountSchema.safeParse({
      fullName: await ask(terminal, "Nama lengkap: "),
      username: await ask(terminal, "Username: "),
      email: await ask(terminal, "Email: "),
    });
  } finally {
    terminal.close();
  }

  if (!account.success) {
    throw new Error(
      account.error.issues[0]?.message ?? "Data akun tidak valid."
    );
  }

  const password = await askHidden("Password (minimal 12 karakter): ");
  const confirmation = await askHidden("Ulangi password: ");

  if (password.length < 12 || password.length > 128) {
    throw new Error("Password harus 12 sampai 128 karakter.");
  }

  if (password !== confirmation) {
    throw new Error("Password tidak cocok.");
  }

  const data = account.data;
  const prisma = createPrismaClient();

  try {
    const existing = await prisma.users.findFirst({
      where: {
        OR: [{ username: data.username }, { email: data.email }],
      },
    });

    if (existing) {
      throw new Error("Username atau email sudah digunakan.");
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
    });

    const user = await prisma.users.create({
      data: {
        username: data.username,
        email: data.email,
        password_hash: passwordHash,
        full_name: data.fullName,
        role,
        status: "active",
      },
    });

    console.log(`Akun ${role} berhasil dibuat!`);
    console.log(`Username: ${user.username}`);
    console.log(`Database: ${process.env.DB_NAME}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error("Gagal:", message);
  process.exitCode = 1;
});
