import { z } from "zod";
import { connection, NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/session";
import { getCustomerBookingDetails } from "@/modules/booking/booking.service";

const bookingCodeSchema = z.string().regex(/^BK-[A-F0-9]{20}$/);

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ bookingCode: string }> }
) {
  await connection();

  try {
    const customer = await getCurrentCustomer();
    if (!customer) {
      return NextResponse.json(
        { success: false, message: "Login diperlukan untuk melihat booking." },
        { status: 401 }
      );
    }

    const { bookingCode } = await params;
    const parsedCode = bookingCodeSchema.safeParse(bookingCode);
    if (!parsedCode.success) {
      return NextResponse.json(
        { success: false, message: "Kode booking tidak valid." },
        { status: 400 }
      );
    }

    const booking = await getCustomerBookingDetails(
      customer.id,
      parsedCode.data
    );
    if (!booking) {
      return NextResponse.json(
        { success: false, message: "Booking tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: booking,
    });
  } catch (error) {
    console.error("Get booking details error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil detail booking." },
      { status: 500 }
    );
  }
}
