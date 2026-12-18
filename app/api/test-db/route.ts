
import { connection, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  await connection();

  try {
    const rows = await prisma.$queryRaw<{ connected: bigint }[]>`
      SELECT 1 AS connected
    `;

    return NextResponse.json({
      success: true,
      message: "Database MySQL berhasil terhubung!",
      data: rows.map(({ connected }) => ({
        connected: Number(connected),
      })),
    });
  } catch (error) {
    console.error("Database connection error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Database MySQL gagal terhubung.",
      },
      { status: 500 }
    );
  }
}
