import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getTodayDateOnly, parseDateOnly } from "@/lib/date-only";
import type { AdminRoomInput } from "@/modules/admin/rooms.validation";

export class AdminRoomNotFoundError extends Error {
  constructor() {
    super("Kamar tidak ditemukan.");
    this.name = "AdminRoomNotFoundError";
  }
}

export class AdminRoomConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdminRoomConflictError";
  }
}

export type RoomOperationalStatus =
  | "occupied"
  | "available"
  | "maintenance"
  | "unknown";

function isRoomNumberConstraintError(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

export async function getAdminRooms() {
  const [rooms, roomTypes, facilities] = await Promise.all([
    prisma.rooms.findMany({
      orderBy: [{ room_number: "asc" }, { id: "asc" }],
      select: {
        id: true,
        room_number: true,
        room_type_id: true,
        room_type: true,
        price: true,
        capacity: true,
        description: true,
        status: true,
        room_types: {
          select: { type_name: true },
        },
        room_facilities: {
          select: {
            facility_id: true,
            facilities: {
              select: { name: true },
            },
          },
        },
        _count: {
          select: { bookings: true },
        },
      },
    }),
    prisma.room_types.findMany({
      orderBy: { type_name: "asc" },
      select: {
        id: true,
        type_name: true,
        base_price: true,
        capacity: true,
      },
    }),
    prisma.facilities.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        description: true,
        _count: {
          select: { room_facilities: true },
        },
      },
    }),
  ]);

  return {
    rooms: rooms.map((room) => ({
      id: room.id,
      roomNumber: room.room_number,
      roomTypeId: room.room_type_id,
      roomType: room.room_types?.type_name ?? room.room_type,
      price: Number(room.price.toString()),
      capacity: room.capacity,
      description: room.description,
      status: room.status,
      bookingCount: room._count.bookings,
      facilityIds: room.room_facilities.map((facility) => facility.facility_id),
      facilities: room.room_facilities.map(
        (facility) => facility.facilities.name
      ),
    })),
    roomTypes: roomTypes.map((roomType) => ({
      id: roomType.id,
      name: roomType.type_name,
      basePrice: Number(roomType.base_price.toString()),
      capacity: roomType.capacity,
    })),
    facilities: facilities.map((facility) => ({
      id: facility.id,
      name: facility.name,
      description: facility.description,
      roomCount: facility._count.room_facilities,
    })),
  };
}

export async function getRoomOperationsOverview() {
  const today = parseDateOnly(getTodayDateOnly());
  if (!today) {
    throw new Error("Tanggal hotel hari ini tidak valid.");
  }

  const rooms = await prisma.rooms.findMany({
    orderBy: [{ room_number: "asc" }, { id: "asc" }],
    select: {
      room_number: true,
      room_type: true,
      status: true,
      capacity: true,
      price: true,
      bookings: {
        where: {
          booking_status: "checked_in",
          check_in: { lte: today },
          check_out: { gt: today },
        },
        orderBy: [{ check_in: "desc" }, { id: "desc" }],
        take: 1,
        select: { check_out: true },
      },
    },
  });

  const items = rooms.map((room) => {
    const status: RoomOperationalStatus =
      room.status === "maintenance"
        ? "maintenance"
        : room.status === "occupied" || room.bookings.length > 0
          ? "occupied"
          : room.status === "available"
            ? "available"
            : "unknown";

    return {
      roomNumber: room.room_number,
      roomType: room.room_type,
      status,
      capacity: room.capacity,
      price: Number(room.price.toString()),
      checkOut: room.bookings[0]?.check_out.toISOString().slice(0, 10) ?? null,
    };
  });

  return {
    totalRooms: items.length,
    occupiedRooms: items.filter((room) => room.status === "occupied").length,
    availableRooms: items.filter((room) => room.status === "available").length,
    maintenanceRooms: items.filter((room) => room.status === "maintenance").length,
    unknownRooms: items.filter((room) => room.status === "unknown").length,
    rooms: items,
  };
}

async function validateRoomType(
  roomTypeId: number,
  transaction: Prisma.TransactionClient
) {
  const roomType = await transaction.room_types.findUnique({
    where: { id: roomTypeId },
    select: { id: true, type_name: true },
  });
  if (!roomType) {
    throw new AdminRoomConflictError("Tipe kamar yang dipilih tidak ditemukan.");
  }
  return roomType;
}

async function validateFacilityIds(
  facilityIds: number[],
  transaction: Prisma.TransactionClient
) {
  if (facilityIds.length === 0) {
    return;
  }

  const count = await transaction.facilities.count({
    where: { id: { in: facilityIds } },
  });
  if (count !== facilityIds.length) {
    throw new AdminRoomConflictError(
      "Salah satu fasilitas yang dipilih sudah tidak tersedia."
    );
  }
}

async function replaceRoomFacilities(
  roomId: number,
  facilityIds: number[],
  transaction: Prisma.TransactionClient
) {
  await transaction.room_facilities.deleteMany({ where: { room_id: roomId } });
  if (facilityIds.length > 0) {
    await transaction.room_facilities.createMany({
      data: facilityIds.map((facilityId) => ({
        room_id: roomId,
        facility_id: facilityId,
      })),
    });
  }
}

export async function createAdminRoom(input: AdminRoomInput) {
  try {
    return await prisma.$transaction(async (tx) => {
      const [existingRoom, roomType] = await Promise.all([
        tx.rooms.findUnique({
          where: { room_number: input.roomNumber },
          select: { id: true },
        }),
        validateRoomType(input.roomTypeId, tx),
      ]);

      if (existingRoom) {
        throw new AdminRoomConflictError("Nomor kamar sudah digunakan.");
      }
      await validateFacilityIds(input.facilityIds, tx);

      const room = await tx.rooms.create({
        data: {
          room_number: input.roomNumber,
          room_type_id: roomType.id,
          room_type: roomType.type_name,
          price: input.price,
          capacity: input.capacity,
          description: input.description || null,
          status: input.status,
        },
        select: { id: true },
      });

      await replaceRoomFacilities(room.id, input.facilityIds, tx);
      return { id: room.id };
    });
  } catch (error) {
    if (isRoomNumberConstraintError(error)) {
      throw new AdminRoomConflictError("Nomor kamar sudah digunakan.");
    }
    throw error;
  }
}

export async function updateAdminRoom(
  roomId: number,
  input: AdminRoomInput
) {
  try {
    return await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
        SELECT id
        FROM rooms
        WHERE id = ${roomId}
        FOR UPDATE
      `;

      const currentRoom = await tx.rooms.findUnique({
        where: { id: roomId },
        select: {
          id: true,
          room_number: true,
          room_type_id: true,
          room_type: true,
        },
      });
      if (!currentRoom) {
        throw new AdminRoomNotFoundError();
      }

      const [existingRoom, roomType, bookingCount, largestActiveBooking] =
        await Promise.all([
          tx.rooms.findFirst({
            where: {
              room_number: input.roomNumber,
              id: { not: roomId },
            },
            select: { id: true },
          }),
          validateRoomType(input.roomTypeId, tx),
          tx.bookings.count({ where: { room_id: roomId } }),
          tx.bookings.findFirst({
            where: {
              room_id: roomId,
              OR: [
                {
                  booking_status: {
                    in: ["pending", "confirmed", "checked_in"],
                  },
                },
                { booking_status: null },
              ],
            },
            orderBy: { guest_count: "desc" },
            select: { guest_count: true },
          }),
        ]);

      if (existingRoom) {
        throw new AdminRoomConflictError("Nomor kamar sudah digunakan.");
      }
      await validateFacilityIds(input.facilityIds, tx);

      if (
        bookingCount > 0 &&
        (currentRoom.room_number !== input.roomNumber ||
          (currentRoom.room_type_id !== input.roomTypeId &&
            currentRoom.room_type !== roomType.type_name))
      ) {
        throw new AdminRoomConflictError(
          "Nomor dan tipe kamar tidak dapat diubah karena sudah memiliki riwayat booking."
        );
      }

      if (
        largestActiveBooking &&
        input.capacity < largestActiveBooking.guest_count
      ) {
        throw new AdminRoomConflictError(
          "Kapasitas tidak boleh lebih kecil dari jumlah tamu pada booking aktif."
        );
      }

      const room = await tx.rooms.update({
        where: { id: roomId },
        data: {
          room_number: input.roomNumber,
          room_type_id: roomType.id,
          room_type: roomType.type_name,
          price: input.price,
          capacity: input.capacity,
          description: input.description || null,
          status: input.status,
        },
        select: { id: true },
      });

      await replaceRoomFacilities(room.id, input.facilityIds, tx);
      return { id: room.id };
    });
  } catch (error) {
    if (isRoomNumberConstraintError(error)) {
      throw new AdminRoomConflictError("Nomor kamar sudah digunakan.");
    }
    throw error;
  }
}

export async function deleteAdminRoom(roomId: number) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT id
      FROM rooms
      WHERE id = ${roomId}
      FOR UPDATE
    `;

    const room = await tx.rooms.findUnique({
      where: { id: roomId },
      select: { id: true },
    });
    if (!room) {
      throw new AdminRoomNotFoundError();
    }

    const bookingCount = await tx.bookings.count({
      where: { room_id: roomId },
    });
    if (bookingCount > 0) {
      throw new AdminRoomConflictError(
        "Kamar tidak dapat dihapus karena memiliki riwayat booking."
      );
    }

    await tx.rooms.delete({ where: { id: roomId } });
    return { id: roomId };
  });
}
