import { connection, NextResponse } from "next/server";
import { getCurrentStaff } from "@/lib/session";

export async function GET() {
  await connection();

  try {
    const staff = await getCurrentStaff();
    if (!staff) {
      return NextResponse.json(
        { success: false, message: "Sesi staff tidak ditemukan." },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      data: staff,
    });
  } catch (error) {
    console.error("Get staff session error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal memeriksa sesi staff." },
      { status: 500 }
    );
  }
}
