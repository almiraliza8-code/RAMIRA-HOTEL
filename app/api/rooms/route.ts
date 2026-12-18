
import { connection, NextResponse } from "next/server";
import { getAllRooms } from "@/services/rooms.service";

export async function GET() {
  await connection();

  try {
    const rooms = await getAllRooms();

    return NextResponse.json({
      success: true,
      message: "Data kamar berhasil diambil.",
      data: rooms,
    });
  } catch (error) {
    console.error("Get rooms error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengambil data kamar.",
      },
      { status: 500 }
    );
  }
}
