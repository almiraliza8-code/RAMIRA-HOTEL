import { z } from "zod";
import { connection, NextResponse } from "next/server";
import { getCurrentStaff } from "@/lib/session";
import { getAdminBookings } from "@/modules/admin/admin.service";

const bookingsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(1000).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
    status: z
      .enum([
        "all",
        "pending",
        "confirmed",
        "checked_in",
        "checked_out",
        "cancelled",
      ])
      .default("all"),
    q: z.string().trim().max(100).default(""),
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
    if (staff.role !== "admin") {
      return NextResponse.json(
        { success: false, message: "Akses daftar booking hanya tersedia untuk admin." },
        { status: 403 }
      );
    }

    const query = Object.fromEntries(
      new URL(request.url).searchParams.entries()
    );
    const parsed = bookingsQuerySchema.safeParse(query);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            parsed.error.issues[0]?.message ?? "Parameter booking tidak valid.",
        },
        { status: 400 }
      );
    }

    const bookings = await getAdminBookings(
      parsed.data.page,
      parsed.data.limit,
      parsed.data.status,
      parsed.data.q
    );
    return NextResponse.json({
      success: true,
      data: bookings.items,
      pagination: {
        page: parsed.data.page,
        limit: parsed.data.limit,
        total: bookings.total,
        totalPages: Math.ceil(bookings.total / parsed.data.limit),
      },
    });
  } catch (error) {
    console.error("Get admin bookings error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil daftar booking." },
      { status: 500 }
    );
  }
}
