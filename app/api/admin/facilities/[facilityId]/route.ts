import { z } from "zod";
import { connection, NextResponse } from "next/server";
import { canManageRoomsAndFacilities } from "@/lib/authorization";
import { getCurrentStaff } from "@/lib/session";
import {
  AdminFacilityConflictError,
  AdminFacilityNotFoundError,
  deleteAdminFacility,
  updateAdminFacility,
} from "@/modules/admin/facilities.service";
import { adminFacilityInputSchema } from "@/modules/admin/rooms.validation";

const facilityIdSchema = z.coerce.number().int().positive().max(2_147_483_647);

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ facilityId: string }> }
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
        { success: false, message: "Akses petugas tidak mencakup manajemen fasilitas." },
        { status: 403 }
      );
    }

    const { facilityId: rawFacilityId } = await params;
    const parsedId = facilityIdSchema.safeParse(rawFacilityId);
    if (!parsedId.success) {
      return NextResponse.json(
        { success: false, message: "ID fasilitas tidak valid." },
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

    const result = await updateAdminFacility(parsedId.data, parsed.data);
    return NextResponse.json({
      success: true,
      message: "Fasilitas berhasil diperbarui.",
      data: result,
    });
  } catch (error) {
    if (error instanceof AdminFacilityNotFoundError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 404 }
      );
    }
    if (error instanceof AdminFacilityConflictError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 409 }
      );
    }

    console.error("Update admin facility error:", error);
    return NextResponse.json(
      { success: false, message: "Gagal memperbarui fasilitas." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ facilityId: string }> }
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
        { success: false, message: "Akses petugas tidak mencakup manajemen fasilitas." },
        { status: 403 }
      );
    }

    const { facilityId: rawFacilityId } = await params;
    const parsedId = facilityIdSchema.safeParse(rawFacilityId);
    if (!parsedId.success) {
      return NextResponse.json(
        { success: false, message: "ID fasilitas tidak valid." },
        { status: 400 }
      );
    }

    await deleteAdminFacility(parsedId.data);
    return NextResponse.json({
      success: true,
      message: "Fasilitas berhasil dihapus.",
    });
  } catch (error) {
    if (error instanceof AdminFacilityNotFoundError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 404 }
      );
    }
    if (error instanceof AdminFacilityConflictError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 409 }
      );
    }

    console.error("Delete admin facility error:", error);
    return NextResponse.json(
      { success: false, message: "Gagal menghapus fasilitas." },
      { status: 500 }
    );
  }
}
