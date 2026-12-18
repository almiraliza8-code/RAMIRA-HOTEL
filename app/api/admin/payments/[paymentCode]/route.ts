import { z } from "zod";
import { connection, NextResponse } from "next/server";
import { canReviewPayments } from "@/lib/authorization";
import { getCurrentStaff } from "@/lib/session";
import {
  AdminPaymentNotFoundError,
  BookingNotPayableByAdminError,
  PaymentAmountMismatchError,
  PaymentNotReviewableError,
  reviewTransferPayment,
} from "@/modules/payment/payment.service";

const paymentCodeSchema = z.string().regex(/^PAY-[A-F0-9]{20}$/);
const reviewSchema = z
  .object({
    decision: z.enum(["verify", "reject"]),
    notes: z.string().trim().max(500).optional(),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.decision === "reject" && !value.notes) {
      context.addIssue({
        code: "custom",
        message: "Alasan penolakan wajib diisi.",
        path: ["notes"],
      });
    }
  });

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ paymentCode: string }> }
) {
  await connection();

  try {
    const staff = await getCurrentStaff();
    if (!staff) {
      return NextResponse.json(
        { success: false, message: "Login staff diperlukan." },
        { status: 401 }
      );
    }
    if (!canReviewPayments(staff.role)) {
      return NextResponse.json(
        { success: false, message: "Akses staff tidak mencakup verifikasi pembayaran." },
        { status: 403 }
      );
    }

    const { paymentCode } = await params;
    const parsedCode = paymentCodeSchema.safeParse(paymentCode);
    if (!parsedCode.success) {
      return NextResponse.json(
        { success: false, message: "Kode pembayaran tidak valid." },
        { status: 400 }
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Body request harus berupa JSON yang valid." },
        { status: 400 }
      );
    }

    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            parsed.error.issues[0]?.message ?? "Keputusan pembayaran tidak valid.",
        },
        { status: 400 }
      );
    }

    const result = await reviewTransferPayment({
      ...parsed.data,
      paymentCode: parsedCode.data,
      staffId: staff.id,
    });

    return NextResponse.json({
      success: true,
      message:
        parsed.data.decision === "verify"
          ? "Pembayaran diverifikasi. Struk dan kartu kamar hotel sudah diterbitkan."
          : "Pembayaran berhasil ditolak.",
      data: result,
    });
  } catch (error) {
    if (error instanceof AdminPaymentNotFoundError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 404 }
      );
    }

    if (
      error instanceof PaymentNotReviewableError ||
      error instanceof BookingNotPayableByAdminError ||
      error instanceof PaymentAmountMismatchError
    ) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 409 }
      );
    }

    console.error("Review admin payment error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal memproses keputusan pembayaran." },
      { status: 500 }
    );
  }
}
