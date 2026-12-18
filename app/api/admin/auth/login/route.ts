import { z } from "zod";
import { connection, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createStaffSession } from "@/lib/session";
import { verifyPasswordAndUpgrade } from "@/modules/auth/password";

const loginSchema = z
  .object({
    identifier: z.string().trim().min(1).max(100),
    password: z.string().min(1).max(128),
  })
  .strict();
const staffRoleSchema = z.enum(["admin", "manager", "petugas"]);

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

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Data login tidak valid.",
      },
      { status: 400 }
    );
  }

  try {
    const identifier = parsed.data.identifier.toLowerCase();
    const user = await prisma.users.findFirst({
      where: {
        OR: [{ email: identifier }, { username: identifier }],
      },
      select: {
        id: true,
        full_name: true,
        username: true,
        email: true,
        password_hash: true,
        role: true,
        status: true,
      },
    });

    const verification = user
      ? await verifyPasswordAndUpgrade(
          parsed.data.password,
          user.password_hash
        )
      : { matches: false, upgradedHash: null };

    if (
      !user ||
      !verification.matches ||
      user.status !== "active"
    ) {
      return NextResponse.json(
        { success: false, message: "Username/email atau password salah." },
        { status: 401 }
      );
    }

    const staffRole = staffRoleSchema.safeParse(user.role);
    if (!staffRole.success) {
      return NextResponse.json(
        { success: false, message: "Username/email atau password salah." },
        { status: 401 }
      );
    }

    if (verification.upgradedHash) {
      await prisma.users.updateMany({
        where: {
          id: user.id,
          password_hash: user.password_hash,
        },
        data: { password_hash: verification.upgradedHash },
      });
    }

    await createStaffSession(user.id, staffRole.data);

    return NextResponse.json({
      success: true,
      message: "Login berhasil.",
      data: {
        id: user.id,
        full_name: user.full_name,
        username: user.username,
        email: user.email,
        role: staffRole.data,
      },
    });
  } catch (error) {
    console.error("Admin login error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal memproses login admin." },
      { status: 500 }
    );
  }
}
