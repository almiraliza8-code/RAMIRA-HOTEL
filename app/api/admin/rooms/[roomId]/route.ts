import { z } from "zod";
import { connection, NextResponse } from "next/server";
import { canManageRoomsAndFacilities } from "@/lib/authorization";
import { getCurrentStaff } from "@/lib/session";
import {
  AdminRoomConflictError,
  AdminRoomNotFoundError,
  deleteAdminRoom,
  updateAdminRoom,
} from "@/modules/admin/rooms.service";
import { adminRoomInputSchema } from "@/modules/admin/rooms.validation";

const roomIdSchema = z.coerce.number().int().positive().max(2_147_483_647);

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ roomId: string }> }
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
    if (!canManageRoomsAndFacilities(staff.role)) {
      return NextResponse.json(
        { success: false, message: "Akses petugas tidak mencakup manajemen kamar." },
        { status: 403 }
      );
    }

    const { roomId: rawRoomId } = await params;
    const parsedId = roomIdSchema.safeParse(rawRoomId);
    if (!parsedId.success) {
      return NextResponse.json(
        { success: false, message: "ID kamar tidak valid." },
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

    const result = await updateAdminRoom(parsedId.data, parsed.data);

    return NextResponse.json({
      success: true,
      message: "Data kamar berhasil diperbarui.",
      data: result,
    });
  } catch (error) {
    if (error instanceof AdminRoomNotFoundError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 404 }
      );
    }
    if (error instanceof AdminRoomConflictError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 409 }
      );
    }

    console.error("Update admin room error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal memperbarui data kamar." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ roomId: string }> }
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
    if (!canManageRoomsAndFacilities(staff.role)) {
      return NextResponse.json(
        { success: false, message: "Akses petugas tidak mencakup manajemen kamar." },
        { status: 403 }
      );
    }

    const { roomId: rawRoomId } = await params;
    const parsedId = roomIdSchema.safeParse(rawRoomId);
    if (!parsedId.success) {
      return NextResponse.json(
        { success: false, message: "ID kamar tidak valid." },
        { status: 400 }
      );
    }

    await deleteAdminRoom(parsedId.data);
    return NextResponse.json({
      success: true,
      message: "Kamar berhasil dihapus.",
    });
  } catch (error) {
    if (error instanceof AdminRoomNotFoundError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 404 }
      );
    }
    if (error instanceof AdminRoomConflictError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 409 }
      );
    }

    console.error("Delete admin room error:", error);

    return NextResponse.json(
      { success: false, message: "Gagal menghapus kamar." },
      { status: 500 }
    );
  }
}
