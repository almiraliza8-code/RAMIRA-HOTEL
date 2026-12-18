import { connection, NextResponse } from "next/server";
import { clearAdminSession } from "@/lib/session";

export async function POST() {
  await connection();

  try {
    await clearAdminSession();

    return NextResponse.json({
      success: true,
      message: "Logout admin berhasil.",
    });
  } catch (error) {
    console.error("Admin logout error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal memproses logout admin." },
      { status: 500 }
    );
  }
}
