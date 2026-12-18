import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { AdminFacilityInput } from "@/modules/admin/rooms.validation";

export class AdminFacilityNotFoundError extends Error {
  constructor() {
    super("Fasilitas tidak ditemukan.");
    this.name = "AdminFacilityNotFoundError";
  }
}

export class AdminFacilityConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdminFacilityConflictError";
  }
}

export async function createAdminFacility(input: AdminFacilityInput) {
  const existing = await prisma.facilities.findUnique({
    where: { name: input.name },
    select: { id: true },
  });
  if (existing) {
    throw new AdminFacilityConflictError("Nama fasilitas sudah terdaftar.");
  }

  try {
    const facility = await prisma.facilities.create({
      data: {
        name: input.name,
        description: input.description || null,
      },
      select: { id: true },
    });
    return { id: facility.id };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AdminFacilityConflictError("Nama fasilitas sudah terdaftar.");
    }
    throw error;
  }
}

export async function updateAdminFacility(
  facilityId: number,
  input: AdminFacilityInput
) {
  try {
    return await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT id
        FROM facilities
        WHERE id = ${facilityId}
        FOR UPDATE
      `;

      const current = await tx.facilities.findUnique({
        where: { id: facilityId },
        select: { id: true },
      });
      if (!current) {
        throw new AdminFacilityNotFoundError();
      }

      const duplicate = await tx.facilities.findFirst({
        where: {
          name: input.name,
          id: { not: facilityId },
        },
        select: { id: true },
      });
      if (duplicate) {
        throw new AdminFacilityConflictError("Nama fasilitas sudah terdaftar.");
      }

      const facility = await tx.facilities.update({
        where: { id: facilityId },
        data: {
          name: input.name,
          description: input.description || null,
        },
        select: { id: true },
      });
      return { id: facility.id };
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new AdminFacilityConflictError("Nama fasilitas sudah terdaftar.");
    }
    throw error;
  }
}

export async function deleteAdminFacility(facilityId: number) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT id
      FROM facilities
      WHERE id = ${facilityId}
      FOR UPDATE
    `;

    const facility = await tx.facilities.findUnique({
      where: { id: facilityId },
      select: { id: true },
    });
    if (!facility) {
      throw new AdminFacilityNotFoundError();
    }

    const assignedRooms = await tx.room_facilities.count({
      where: { facility_id: facilityId },
    });
    if (assignedRooms > 0) {
      throw new AdminFacilityConflictError(
        "Fasilitas masih digunakan oleh kamar. Hapus fasilitas dari semua kamar terlebih dahulu."
      );
    }

    await tx.facilities.delete({ where: { id: facilityId } });
    return { id: facilityId };
  });
}
