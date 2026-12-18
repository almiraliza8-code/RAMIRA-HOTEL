import { connection, NextResponse } from "next/server";
import { clearCustomerSession } from "@/lib/session";

export async function POST() {
  await connection();

  try {
    await clearCustomerSession();

    return NextResponse.json({
      success: true,
      message: "Logout berhasil.",
    });
  } catch (error) {
    console.error("Customer logout error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal memproses logout." },
      { status: 500 }
    );
  }
}
