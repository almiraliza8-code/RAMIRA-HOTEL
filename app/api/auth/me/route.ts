import { connection, NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/session";

export async function GET() {
  await connection();

  try {
    const user = await getCurrentCustomer();
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Sesi pelanggan tidak ditemukan." },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error("Get customer session error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal memeriksa sesi pelanggan." },
      { status: 500 }
    );
  }
}
