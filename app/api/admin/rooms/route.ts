import { connection, NextResponse } from "next/server";
import { canManageRoomsAndFacilities } from "@/lib/authorization";
import { getCurrentStaff } from "@/lib/session";
import {
  AdminRoomConflictError,
  createAdminRoom,
  getAdminRooms,
} from "@/modules/admin/rooms.service";
import { adminRoomInputSchema } from "@/modules/admin/rooms.validation";

export async function GET() {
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
        { success: false, message: "Akses petugas tidak mencakup manajemen kamar." },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      data: await getAdminRooms(),
    });
  } catch (error) {
    console.error("Get admin rooms error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal mengambil data kamar." },
      { status: 500 }
    );
  }
}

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
        { success: false, message: "Akses petugas tidak mencakup manajemen kamar." },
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

    const parsed = adminRoomInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message:
            parsed.error.issues[0]?.message ?? "Data kamar tidak valid.",
        },
        { status: 400 }
      );
    }

    const result = await createAdminRoom(parsed.data);

    return NextResponse.json(
      {
        success: true,
        message: "Kamar berhasil ditambahkan.",
        data: result,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof AdminRoomConflictError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 409 }
      );
    }

    console.error("Create admin room error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal menambahkan kamar." },
      { status: 500 }
    );
  }
}
