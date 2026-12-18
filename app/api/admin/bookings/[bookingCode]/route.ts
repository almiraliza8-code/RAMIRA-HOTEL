import { z } from "zod";
import { connection, NextResponse } from "next/server";
import { canUpdateBookingStatus } from "@/lib/authorization";
import { getCurrentStaff } from "@/lib/session";
import {
  AdminBookingConflictError,
  AdminBookingNotFoundError,
  AdminBookingTransitionError,
  updateAdminBookingStatus,
} from "@/modules/admin/admin.service";

const bookingCodeSchema = z.string().regex(/^BK-[A-Z0-9]{6,27}$/);
const updateSchema = z
  .object({
    bookingStatus: z.enum([
      "pending",
      "confirmed",
      "checked_in",
      "checked_out",
      "cancelled",
    ]),
  })
  .strict();

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ bookingCode: string }> }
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

    const { bookingCode } = await params;
    const parsedCode = bookingCodeSchema.safeParse(bookingCode);
    if (!parsedCode.success) {
      return NextResponse.json(
        { success: false, message: "Kode booking tidak valid." },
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

    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            parsed.error.issues[0]?.message ?? "Status booking tidak valid.",
        },
        { status: 400 }
      );
    }

    if (!canUpdateBookingStatus(staff.role)) {
      return NextResponse.json(
        {
          success: false,
          message: "Hanya admin yang dapat mengubah status booking.",
        },
        { status: 403 }
      );
    }

    const result = await updateAdminBookingStatus(
      parsedCode.data,
      parsed.data.bookingStatus
    );

    return NextResponse.json({
      success: true,
      message: "Status booking berhasil diperbarui.",
      data: result,
    });
  } catch (error) {
    if (error instanceof AdminBookingNotFoundError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 404 }
      );
    }

    if (
      error instanceof AdminBookingConflictError ||
      error instanceof AdminBookingTransitionError
    ) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 409 }
      );
    }

    console.error("Update admin booking status error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal memperbarui status booking." },
      { status: 500 }
    );
  }
}
