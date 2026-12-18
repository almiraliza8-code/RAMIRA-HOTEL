import { z } from "zod";
import { connection, NextResponse } from "next/server";
import { getBookingHistoryByPhone } from "@/modules/booking/booking.service";

const bookingLookupSchema = z
  .object({
    phone: z
      .string()
      .trim()
      .min(7, "Nomor telepon minimal 7 karakter.")
      .max(20, "Nomor telepon maksimal 20 karakter.")
      .regex(/^[0-9+()\-\s]+$/, "Format nomor telepon tidak valid."),
    page: z.number().int().min(1).max(1000).default(1),
    limit: z.number().int().min(1).max(50).default(10),
  })
  .strict();

export async function POST(request: Request) {
  await connection();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Body request harus berupa JSON yang valid." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const parsed = bookingLookupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        message:
          parsed.error.issues[0]?.message ?? "Data pencarian booking tidak valid.",
      },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const history = await getBookingHistoryByPhone(
      parsed.data.phone,
      parsed.data.page,
      parsed.data.limit
    );

    return NextResponse.json(
      {
        success: true,
        data: history.items,
        pagination: {
          page: parsed.data.page,
          limit: parsed.data.limit,
          total: history.total,
          totalPages: Math.ceil(history.total / parsed.data.limit),
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Look up booking history by phone error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mencari riwayat booking." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
