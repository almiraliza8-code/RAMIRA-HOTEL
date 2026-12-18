import { connection, NextResponse } from "next/server";
import { canManageRoomsAndFacilities } from "@/lib/authorization";
import { getCurrentStaff } from "@/lib/session";
import {
  AdminFacilityConflictError,
  createAdminFacility,
} from "@/modules/admin/facilities.service";
import { adminFacilityInputSchema } from "@/modules/admin/rooms.validation";

export async function POST(request: Request) {
  await connection();

  try {
    const staff = await getCurrentStaff();
    if (!staff) {
      return NextResponse.json(
        { success: false, message: "Login staff diperlukan." },
        { status: 401 }
      );
    }
    if (!canManageRoomsAndFacilities(staff.role)) {
      return NextResponse.json(
        { success: false, message: "Akses petugas tidak mencakup manajemen fasilitas." },
        { status: 403 }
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

    const parsed = adminFacilityInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            parsed.error.issues[0]?.message ?? "Data fasilitas tidak valid.",
        },
        { status: 400 }
      );
    }

    const result = await createAdminFacility(parsed.data);
    return NextResponse.json(
      {
        success: true,
        message: "Fasilitas berhasil ditambahkan.",
        data: result,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof AdminFacilityConflictError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 409 }
      );
    }

    console.error("Create admin facility error:", error);
    return NextResponse.json(
      { success: false, message: "Gagal menambahkan fasilitas." },
      { status: 500 }
    );
  }
}
