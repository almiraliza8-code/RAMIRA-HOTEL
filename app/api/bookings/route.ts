import { z } from "zod";
import { connection, NextResponse } from "next/server";
import { getTodayDateOnly, parseDateOnly } from "@/lib/date-only";
import { getCurrentCustomer } from "@/lib/session";
import {
  BookingConflictError,
  createGuestBooking,
  getCustomerBookingHistory,
  RoomUnavailableError,
} from "@/modules/booking/booking.service";

const bookingHistoryQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  })
  .strict();

const guestBookingSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100),
    email: z
      .string()
      .trim()
      .email()
      .max(100)
      .transform((value) => value.toLowerCase()),
    phone: z
      .string()
      .trim()
      .min(7)
      .max(20)
      .regex(/^[0-9+()\-\s]+$/),
    identityNumber: z.string().trim().max(50).optional(),
    roomId: z.number().int().positive(),
    checkIn: z.string(),
    checkOut: z.string(),
    guests: z.number().int().positive(),
    notes: z.string().trim().max(2000).optional(),
  })
  .strict();

export async function GET(request: Request) {
  await connection();

  try {
    const customer = await getCurrentCustomer();
    if (!customer) {
      return NextResponse.json(
        {
          success: false,
          message: "Login diperlukan untuk melihat riwayat booking.",
        },
        { status: 401 }
      );
    }

    const query = Object.fromEntries(
      new URL(request.url).searchParams.entries()
    );
    const parsed = bookingHistoryQuerySchema.safeParse(query);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            parsed.error.issues[0]?.message ?? "Parameter halaman tidak valid.",
        },
        { status: 400 }
      );
    }

    const history = await getCustomerBookingHistory(
      customer.id,
      parsed.data.page,
      parsed.data.limit
    );

    return NextResponse.json({
      success: true,
      data: history.items,
      pagination: {
        page: parsed.data.page,
        limit: parsed.data.limit,
        total: history.total,
        totalPages: Math.ceil(history.total / parsed.data.limit),
      },
    });
  } catch (error) {
    console.error("Get booking history error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil riwayat booking." },
      { status: 500 }
    );
  }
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

  const parsed = guestBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        message: parsed.error.issues[0]?.message ?? "Data pemesanan tidak valid.",
      },
      { status: 400 }
    );
  }

  const checkIn = parseDateOnly(parsed.data.checkIn);
  const checkOut = parseDateOnly(parsed.data.checkOut);

  if (!checkIn || !checkOut || checkOut <= checkIn) {
    return NextResponse.json(
      {
        success: false,
        message: "Tanggal harus valid dan check-out harus setelah check-in.",
      },
      { status: 400 }
    );
  }

  if (parsed.data.checkIn < getTodayDateOnly()) {
    return NextResponse.json(
      {
        success: false,
        message: "Tanggal check-in tidak boleh berada di masa lalu.",
      },
      { status: 400 }
    );
  }

  try {
    const customer = await getCurrentCustomer();
    const booking = await createGuestBooking({
      ...parsed.data,
      userId: customer?.id,
      checkIn,
      checkOut,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Pemesanan berhasil dibuat.",
        data: {
          bookingCode: booking.booking_code,
          roomId: booking.room_id,
          guests: booking.guest_count,
          checkIn: booking.check_in.toISOString().slice(0, 10),
          checkOut: booking.check_out.toISOString().slice(0, 10),
          totalNights: booking.total_nights,
          totalPrice: Number(booking.total_price.toString()),
          bookingStatus: booking.booking_status,
          paymentStatus: booking.payment_status,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof BookingConflictError || error instanceof RoomUnavailableError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 409 }
      );
    }

    console.error("Create booking error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal membuat pemesanan." },
      { status: 500 }
    );
  }
}
