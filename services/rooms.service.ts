
import { prisma } from "@/lib/prisma";
import type { Room, RoomType } from "@/modules/rooms/rooms.types";

type RoomQueryRow = Omit<Room, "price" | "room_type" | "facilities"> & {
  price: { toString(): string };
  room_types: { type_name: string } | null;
  room_facilities: {
    facilities: {
      name: string;
    };
  }[];
};

const roomSelect = {
  id: true,
  room_number: true,
  room_type_id: true,
  price: true,
  capacity: true,
  description: true,
  status: true,
  room_types: {
    select: {
      type_name: true,
    },
  },
  room_facilities: {
    select: {
      facilities: {
        select: {
          name: true,
        },
      },
    },
    orderBy: {
      facility_id: "asc",
    },
  },
} as const;

function mapRoom({
  room_types,
  room_facilities,
  price,
  ...room
}: RoomQueryRow): Room {
  return {
    ...room,
    room_type: room_types?.type_name ?? null,
    price: Number(price.toString()),
    facilities: room_facilities.map(({ facilities }) => facilities.name),
  };
}

export async function getAllRooms(): Promise<Room[]> {
  const rows = await prisma.rooms.findMany({
    select: roomSelect,
    orderBy: {
      room_number: "asc",
    },
  });

  return rows.map(mapRoom);
}

export async function getRoomById(id: number): Promise<Room | null> {
  const row = await prisma.rooms.findUnique({
    where: { id },
    select: roomSelect,
  });

  return row ? mapRoom(row) : null;
}

export async function searchAvailableRooms({
  checkIn,
  checkOut,
  guests,
}: {
  checkIn: Date;
  checkOut: Date;
  guests: number;
}): Promise<Room[]> {
  const rows = await prisma.rooms.findMany({
    where: {
      status: "available",
      capacity: {
        gte: guests,
      },
      bookings: {
        none: {
          check_in: {
            lt: checkOut,
          },
          check_out: {
            gt: checkIn,
          },
          OR: [
            {
              booking_status: {
                in: ["pending", "confirmed", "checked_in"],
              },
            },
            {
              booking_status: null,
            },
          ],
        },
      },
    },
    select: roomSelect,
    orderBy: {
      room_number: "asc",
    },
  });

  return rows.map(mapRoom);
}

export async function getRoomTypes(): Promise<RoomType[]> {
  const rows = await prisma.room_types.findMany({
    select: {
      id: true,
      type_name: true,
      description: true,
      base_price: true,
      capacity: true,
    },
    orderBy: {
      id: "asc",
    },
  });

  return rows.map(({ base_price, ...roomType }) => ({
    ...roomType,
    base_price: Number(base_price.toString()),
  }));
}
