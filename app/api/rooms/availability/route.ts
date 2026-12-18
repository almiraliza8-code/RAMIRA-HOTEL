import { connection, NextResponse } from "next/server";
import { getTodayDateOnly, parseDateOnly } from "@/lib/date-only";
import { searchAvailableRooms } from "@/services/rooms.service";

export async function GET(request: Request) {
  await connection();

  const searchParams = new URL(request.url).searchParams;
  const checkIn = parseDateOnly(searchParams.get("checkIn"));
  const checkOut = parseDateOnly(searchParams.get("checkOut"));
  const guests = Number(searchParams.get("guests") ?? "1");

  if (!checkIn) {
    return NextResponse.json(
      { success: false, message: "Tanggal check-in harus berformat YYYY-MM-DD." },
      { status: 400 }
    );
  }

  if (!checkOut) {
    return NextResponse.json(
      { success: false, message: "Tanggal check-out harus berformat YYYY-MM-DD." },
      { status: 400 }
    );
  }

  if (checkOut <= checkIn) {
    return NextResponse.json(
      { success: false, message: "Tanggal check-out harus setelah check-in." },
      { status: 400 }
    );
  }

  const checkInValue = searchParams.get("checkIn");
  if (checkInValue && checkInValue < getTodayDateOnly()) {
    return NextResponse.json(
      {
        success: false,
        message: "Tanggal check-in tidak boleh berada di masa lalu.",
      },
      { status: 400 }
    );
  }

  if (!Number.isSafeInteger(guests) || guests < 1) {
    return NextResponse.json(
      { success: false, message: "Jumlah tamu minimal 1 orang." },
      { status: 400 }
    );
  }

  try {
    const rooms = await searchAvailableRooms({ checkIn, checkOut, guests });

    return NextResponse.json({
      success: true,
      message: "Kamar tersedia berhasil dicari.",
      data: rooms,
    });
  } catch (error) {
    console.error("Search available rooms error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal mencari kamar tersedia.",
      },
      { status: 500 }
    );
  }
}
