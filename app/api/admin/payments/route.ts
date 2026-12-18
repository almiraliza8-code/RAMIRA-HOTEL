import { z } from "zod";
import { connection, NextResponse } from "next/server";
import { canReviewPayments } from "@/lib/authorization";
import { getCurrentStaff } from "@/lib/session";
import { getPendingPayments } from "@/modules/payment/payment.service";

const paymentsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  })
  .strict();

export async function GET(request: Request) {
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
        { success: false, message: "Akses staff tidak mencakup pembayaran." },
        { status: 403 }
      );
    }

    const query = Object.fromEntries(
      new URL(request.url).searchParams.entries()
    );
    const parsed = paymentsQuerySchema.safeParse(query);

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

    const pending = await getPendingPayments(
      parsed.data.page,
      parsed.data.limit
    );

    return NextResponse.json({
      success: true,
      data: pending.items,
      pagination: {
        page: parsed.data.page,
        limit: parsed.data.limit,
        total: pending.total,
        totalPages: Math.ceil(pending.total / parsed.data.limit),
      },
    });
  } catch (error) {
    console.error("Get admin pending payments error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil antrean pembayaran." },
      { status: 500 }
    );
  }
}
