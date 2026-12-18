import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { mapBookingDocuments } from "@/modules/booking/booking-documents";

export interface GuestBookingInput {
  fullName: string;
  email: string;
  phone: string;
  identityNumber?: string;
  roomId: number;
  userId?: number;
  checkIn: Date;
  checkOut: Date;
  guests: number;
  notes?: string;
}

export class RoomUnavailableError extends Error {
  constructor() {
    super("Kamar tidak tersedia untuk tanggal atau jumlah tamu tersebut.");
    this.name = "RoomUnavailableError";
  }
}

export class BookingConflictError extends Error {
  constructor() {
    super("Kamar sudah dipesan untuk rentang tanggal tersebut.");
    this.name = "BookingConflictError";
  }
}

function createBookingCode(): string {
  return `BK-${randomBytes(10).toString("hex").toUpperCase()}`;
}

export async function createGuestBooking(input: GuestBookingInput) {
  const totalNights =
    (input.checkOut.getTime() - input.checkIn.getTime()) / 86_400_000;

  if (!Number.isInteger(totalNights) || totalNights < 1) {
    throw new RangeError("Tanggal check-out harus setelah check-in.");
  }

  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT id
      FROM rooms
      WHERE id = ${input.roomId}
      FOR UPDATE
    `;

    const room = await tx.rooms.findUnique({
      where: {
        id: input.roomId,
      },
      select: {
        id: true,
        price: true,
        capacity: true,
        status: true,
      },
    });

    if (
      !room ||
      room.status !== "available" ||
      room.capacity < input.guests
    ) {
      throw new RoomUnavailableError();
    }

    const overlappingBooking = await tx.bookings.findFirst({
      where: {
        room_id: room.id,
        check_in: {
          lt: input.checkOut,
        },
        check_out: {
          gt: input.checkIn,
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
      select: {
        id: true,
      },
    });

    if (overlappingBooking) {
      throw new BookingConflictError();
    }

    const guest = await tx.guests.create({
      data: {
        full_name: input.fullName,
        email: input.email,
        phone: input.phone,
        identity_number: input.identityNumber || null,
      },
      select: {
        id: true,
      },
    });

    return tx.bookings.create({
      data: {
        booking_code: createBookingCode(),
        guest_id: guest.id,
        room_id: room.id,
        user_id: input.userId ?? null,
        guest_count: input.guests,
        check_in: input.checkIn,
        check_out: input.checkOut,
        total_nights: totalNights,
        total_price: room.price.mul(totalNights),
        booking_status: "pending",
        payment_status: "unpaid",
        notes: input.notes || null,
      },
      select: {
        booking_code: true,
        room_id: true,
        guest_count: true,
        check_in: true,
        check_out: true,
        total_nights: true,
        total_price: true,
        booking_status: true,
        payment_status: true,
      },
    });
  });
}

async function getBookingHistory(
  where:
    | { user_id: number }
    | { guests: { is: { phone: string } } },
  page: number,
  limit: number
) {
  const [bookings, total] = await Promise.all([
    prisma.bookings.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: [{ created_at: "desc" }, { id: "desc" }],
      select: {
        booking_code: true,
        guest_count: true,
        check_in: true,
        check_out: true,
        total_nights: true,
        total_price: true,
        booking_status: true,
        payment_status: true,
        created_at: true,
        rooms: {
          select: {
            room_number: true,
            room_type: true,
          },
        },
        guests: {
          select: {
            full_name: true,
          },
        },
        payment_receipts: {
          select: {
            receipt_number: true,
            booking_code: true,
            guest_name: true,
            guest_email: true,
            room_number: true,
            room_type: true,
            guest_count: true,
            check_in: true,
            check_out: true,
            total_nights: true,
            payment_method: true,
            amount: true,
            paid_at: true,
          },
        },
        hotel_cards: {
          select: {
            card_number: true,
            booking_code: true,
            guest_name: true,
            room_number: true,
            room_type: true,
            guest_count: true,
            check_in: true,
            check_out: true,
            status: true,
          },
        },
      },
    }),
    prisma.bookings.count({ where }),
  ]);

  return {
    total,
    items: bookings.map((booking) => ({
      bookingCode: booking.booking_code,
      guestCount: booking.guest_count,
      checkIn: booking.check_in.toISOString().slice(0, 10),
      checkOut: booking.check_out.toISOString().slice(0, 10),
      totalNights: booking.total_nights,
      totalPrice: Number(booking.total_price.toString()),
      bookingStatus: booking.booking_status,
      paymentStatus: booking.payment_status,
      createdAt: booking.created_at?.toISOString() ?? null,
      room: {
        roomNumber: booking.rooms.room_number,
        type: booking.rooms.room_type,
      },
      guestName: booking.guests.full_name,
      ...mapBookingDocuments(booking.payment_receipts, booking.hotel_cards),
    })),
  };
}

export async function getCustomerBookingHistory(
  userId: number,
  page: number,
  limit: number
) {
  return getBookingHistory({ user_id: userId }, page, limit);
}

export async function getBookingHistoryByPhone(
  phone: string,
  page: number,
  limit: number
) {
  return getBookingHistory({ guests: { is: { phone } } }, page, limit);
}

export async function getCustomerBookingDetails(
  userId: number,
  bookingCode: string
) {
  const booking = await prisma.bookings.findFirst({
    where: {
      user_id: userId,
      booking_code: bookingCode,
    },
    select: {
      booking_code: true,
      guest_count: true,
      check_in: true,
      check_out: true,
      total_nights: true,
      total_price: true,
      booking_status: true,
      payment_status: true,
      notes: true,
      created_at: true,
      rooms: {
        select: {
          room_number: true,
          room_type: true,
          capacity: true,
          description: true,
        },
      },
      guests: {
        select: {
          full_name: true,
          email: true,
          phone: true,
        },
      },
      payments: {
        select: {
          payment_code: true,
          amount: true,
          payment_method: true,
          payment_status: true,
          payment_date: true,
        },
        orderBy: [{ created_at: "desc" }, { id: "desc" }],
      },
      payment_receipts: {
        select: {
          receipt_number: true,
          booking_code: true,
          guest_name: true,
          guest_email: true,
          room_number: true,
          room_type: true,
          guest_count: true,
          check_in: true,
          check_out: true,
          total_nights: true,
          payment_method: true,
          amount: true,
          paid_at: true,
        },
      },
      hotel_cards: {
        select: {
          card_number: true,
          booking_code: true,
          guest_name: true,
          room_number: true,
          room_type: true,
          guest_count: true,
          check_in: true,
          check_out: true,
          status: true,
        },
      },
    },
  });

  if (!booking) {
    return null;
  }

  const storedBookingCode = booking.booking_code;
  const checkIn = booking.check_in.toISOString().slice(0, 10);
  const checkOut = booking.check_out.toISOString().slice(0, 10);
  const totalPrice = Number(booking.total_price.toString());
  const documents = mapBookingDocuments(
    booking.payment_receipts,
    booking.hotel_cards
  );

  return {
    bookingCode: storedBookingCode,
    guestCount: booking.guest_count,
    checkIn,
    checkOut,
    totalNights: booking.total_nights,
    totalPrice,
    bookingStatus: booking.booking_status,
    paymentStatus: booking.payment_status,
    notes: booking.notes,
    createdAt: booking.created_at?.toISOString() ?? null,
    room: {
      roomNumber: booking.rooms.room_number,
      type: booking.rooms.room_type,
      capacity: booking.rooms.capacity,
      description: booking.rooms.description,
    },
    guest: {
      fullName: booking.guests.full_name,
      email: booking.guests.email,
      phone: booking.guests.phone,
    },
    payments: booking.payments.map((payment) => ({
      paymentCode: payment.payment_code,
      amount: Number(payment.amount.toString()),
      method: payment.payment_method,
      status: payment.payment_status,
      paidAt: payment.payment_date?.toISOString() ?? null,
    })),
    receipt: documents.receipt,
    hotelCard: documents.hotelCard,
  };
}
