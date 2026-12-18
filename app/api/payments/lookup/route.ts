import { z } from "zod";
import { connection, NextResponse } from "next/server";
import { getPaymentAccount } from "@/lib/payment-account";
import { getBookingPaymentDetails } from "@/modules/payment/payment.service";

const paymentLookupSchema = z
  .object({
    bookingCode: z.string().regex(/^BK-[A-F0-9]{20}$/),
    email: z.string().trim().email().max(100).transform((value) => value.toLowerCase()),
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
      { status: 400 }
    );
  }

  const parsed = paymentLookupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        message:
          parsed.error.issues[0]?.message ?? "Data pencarian booking tidak valid.",
      },
      { status: 400 }
    );
  }

  try {
    const booking = await getBookingPaymentDetails(parsed.data);
    if (!booking) {
      return NextResponse.json(
        { success: false, message: "Booking tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        ...booking,
        paymentAccount: getPaymentAccount(),
      },
    });
  } catch (error) {
    console.error("Get payment details error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil detail pembayaran." },
      { status: 500 }
    );
  }
}
