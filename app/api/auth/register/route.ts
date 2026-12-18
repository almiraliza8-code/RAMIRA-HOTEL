import { z } from "zod";
import { connection, NextResponse } from "next/server";
import { hashPassword } from "@/modules/auth/password";
import { prisma } from "@/lib/prisma";

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .min(3)
      .max(50)
      .regex(/^[a-z0-9._-]+$/),
    email: z.string().trim().toLowerCase().email().max(100),
    password: z.string().min(12).max(128),
  })
  .strict();

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

export async function POST(request: Request) {
  await connection();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Body request harus berupa JSON yang valid." },
      { status: 400 }
    );
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Data registrasi tidak valid.",
      },
      { status: 400 }
    );
  }

  try {
    const user = await prisma.users.create({
      data: {
        full_name: parsed.data.fullName,
        username: parsed.data.username,
        email: parsed.data.email,
        password_hash: await hashPassword(parsed.data.password),
        role: "customer",
        status: "active",
      },
      select: {
        id: true,
        full_name: true,
        username: true,
        email: true,
        role: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Akun pelanggan berhasil dibuat.",
        data: user,
      },
      { status: 201 }
    );
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return NextResponse.json(
        { success: false, message: "Username atau email sudah terdaftar." },
        { status: 409 }
      );
    }

    console.error("Register customer error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal membuat akun pelanggan." },
      { status: 500 }
    );
  }
}
