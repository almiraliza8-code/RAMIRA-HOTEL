import { prisma } from "@/lib/prisma";

export type AdminBookingStatus =
  | "pending"
  | "confirmed"
  | "checked_in"
  | "checked_out"
  | "cancelled";

export type AdminBookingStatusFilter = AdminBookingStatus | "all";

export class AdminBookingNotFoundError extends Error {
  constructor() {
    super("Booking tidak ditemukan.");
    this.name = "AdminBookingNotFoundError";
  }
}

export class AdminBookingTransitionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdminBookingTransitionError";
  }
}

export class AdminBookingConflictError extends Error {
  constructor() {
    super("Kamar memiliki booking aktif lain pada tanggal tersebut.");
    this.name = "AdminBookingConflictError";
  }
}

export async function getAdminDashboardSummary(
  includeOperationsMetrics = true
) {
  const [totalBookings, bookingStatusGroups, operationsMetrics, recentBookings] =
    await Promise.all([
    prisma.bookings.count(),
    prisma.bookings.groupBy({
      by: ["booking_status"],
      _count: { _all: true },
    }),
    includeOperationsMetrics
      ? Promise.all([
          prisma.rooms.count(),
          prisma.payments.aggregate({
            where: { payment_status: "success" },
            _sum: { amount: true },
          }),
          prisma.payments.count({
            where: {
              payment_method: "transfer",
              payment_status: "pending",
              proof_file: { not: null },
            },
          }),
        ])
      : Promise.resolve(null),
    prisma.bookings.findMany({
        take: 5,
        orderBy: [{ created_at: "desc" }, { id: "desc" }],
        select: {
          booking_code: true,
          guest_count: true,
          check_in: true,
          check_out: true,
          total_price: true,
          booking_status: true,
          payment_status: true,
          created_at: true,
          guests: {
            select: {
              full_name: true,
            },
          },
          rooms: {
            select: {
              room_number: true,
              room_type: true,
            },
          },
        },
      }),
    ]);

  const bookingStatusCounts = {
    pending: 0,
    confirmed: 0,
    checkedIn: 0,
    checkedOut: 0,
    cancelled: 0,
  };
  for (const group of bookingStatusGroups) {
    if (group.booking_status === "pending") {
      bookingStatusCounts.pending = group._count._all;
    } else if (group.booking_status === "confirmed") {
      bookingStatusCounts.confirmed = group._count._all;
    } else if (group.booking_status === "checked_in") {
      bookingStatusCounts.checkedIn = group._count._all;
    } else if (group.booking_status === "checked_out") {
      bookingStatusCounts.checkedOut = group._count._all;
    } else if (group.booking_status === "cancelled") {
      bookingStatusCounts.cancelled = group._count._all;
    }
  }

  return {
    totalBookings,
    bookingStatusCounts,
    totalRooms: operationsMetrics?.[0] ?? null,
    verifiedRevenue: operationsMetrics
      ? Number(operationsMetrics[1]._sum.amount?.toString() ?? "0")
      : null,
    pendingProofs: operationsMetrics?.[2] ?? null,
    recentBookings: recentBookings.map((booking) => ({
      bookingCode: booking.booking_code,
      guestName: booking.guests.full_name,
      roomNumber: booking.rooms.room_number,
      roomType: booking.rooms.room_type,
      guestCount: booking.guest_count,
      checkIn: booking.check_in.toISOString().slice(0, 10),
      checkOut: booking.check_out.toISOString().slice(0, 10),
      totalPrice: Number(booking.total_price.toString()),
      bookingStatus: booking.booking_status,
      paymentStatus: booking.payment_status,
      createdAt: booking.created_at?.toISOString() ?? null,
    })),
  };
}

export async function getManagerOperationalReport() {
  const [
    staff,
    paymentActions,
    paymentMethods,
    verifiedPayments,
    pendingProofs,
    rejectedPayments,
  ] = await Promise.all([
      prisma.users.findMany({
        where: { role: "petugas" },
        orderBy: [{ full_name: "asc" }, { id: "asc" }],
        select: {
          id: true,
          full_name: true,
          role: true,
        },
      }),
      prisma.payments.groupBy({
        by: ["verified_by", "payment_status"],
        where: {
          verified_by: { not: null },
          payment_status: { in: ["success", "failed"] },
        },
        _count: { _all: true },
        _sum: { amount: true },
      }),
      prisma.payments.groupBy({
        by: ["payment_method"],
        where: { payment_status: "success" },
        _count: { _all: true },
        _sum: { amount: true },
      }),
      prisma.payments.aggregate({
        where: { payment_status: "success" },
        _count: { _all: true },
        _sum: { amount: true },
      }),
      prisma.payments.count({
        where: {
          payment_method: "transfer",
          payment_status: "pending",
          proof_file: { not: null },
        },
      }),
      prisma.payments.count({
        where: {
          payment_method: "transfer",
          payment_status: "failed",
          proof_file: { not: null },
        },
      }),
    ]);

  const performanceByStaff = new Map<
    number,
    { approvedCount: number; rejectedCount: number; approvedAmount: number }
  >(
    staff.map((user) => [
      user.id,
      { approvedCount: 0, rejectedCount: 0, approvedAmount: 0 },
    ])
  );

  for (const action of paymentActions) {
    if (action.verified_by === null) {
      continue;
    }

    const performance = performanceByStaff.get(action.verified_by);
    if (!performance) {
      continue;
    }

    if (action.payment_status === "success") {
      performance.approvedCount = action._count._all;
      performance.approvedAmount = Number(
        action._sum.amount?.toString() ?? "0"
      );
    } else if (action.payment_status === "failed") {
      performance.rejectedCount = action._count._all;
    }
  }

  return {
    totalRevenue: Number(verifiedPayments._sum.amount?.toString() ?? "0"),
    successfulPayments: verifiedPayments._count._all,
    pendingProofs,
    rejectedPayments,
    paymentMethods: paymentMethods.map((method) => ({
      method: method.payment_method,
      count: method._count._all,
      amount: Number(method._sum.amount?.toString() ?? "0"),
    })),
    staffPerformance: staff.map((user) => ({
      id: user.id,
      name: user.full_name,
      role: user.role,
      ...(performanceByStaff.get(user.id) ?? {
        approvedCount: 0,
        rejectedCount: 0,
        approvedAmount: 0,
      }),
    })),
  };
}

export async function getAdminBookings(
  page: number,
  limit: number,
  status: AdminBookingStatusFilter,
  query: string
) {
  const where = {
    ...(status === "all" ? {} : { booking_status: status }),
    ...(query
      ? {
          OR: [
            { booking_code: { contains: query } },
            { guests: { is: { full_name: { contains: query } } } },
            { guests: { is: { email: { contains: query } } } },
          ],
        }
      : {}),
  };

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
        notes: true,
        created_at: true,
        guests: {
          select: {
            full_name: true,
            email: true,
            phone: true,
          },
        },
        rooms: {
          select: {
            room_number: true,
            room_type: true,
          },
        },
        payments: {
          take: 1,
          orderBy: [{ created_at: "desc" }, { id: "desc" }],
          select: {
            payment_code: true,
            payment_method: true,
            payment_status: true,
            proof_file: true,
          },
        },
      },
    }),
    prisma.bookings.count({ where }),
  ]);

  return {
    total,
    items: bookings.map((booking) => {
      const latestPayment = booking.payments[0] ?? null;
      return {
        bookingCode: booking.booking_code,
        guestName: booking.guests.full_name,
        guestEmail: booking.guests.email,
        guestPhone: booking.guests.phone,
        roomNumber: booking.rooms.room_number,
        roomType: booking.rooms.room_type,
        guestCount: booking.guest_count,
        checkIn: booking.check_in.toISOString().slice(0, 10),
        checkOut: booking.check_out.toISOString().slice(0, 10),
        totalNights: booking.total_nights,
        totalPrice: Number(booking.total_price.toString()),
        bookingStatus: booking.booking_status,
        paymentStatus: booking.payment_status,
        notes: booking.notes,
        createdAt: booking.created_at?.toISOString() ?? null,
        latestPayment: latestPayment
          ? {
              paymentCode: latestPayment.payment_code,
              method: latestPayment.payment_method,
              status: latestPayment.payment_status,
              proofAvailable: Boolean(latestPayment.proof_file),
            }
          : null,
      };
    }),
  };
}

export async function updateAdminBookingStatus(
  bookingCode: string,
  nextStatus: AdminBookingStatus
) {
  const reference = await prisma.bookings.findUnique({
    where: { booking_code: bookingCode },
    select: { id: true, room_id: true },
  });

  if (!reference) {
    throw new AdminBookingNotFoundError();
  }

  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT id
      FROM rooms
      WHERE id = ${reference.room_id}
      FOR UPDATE
    `;
    await tx.$queryRaw`
      SELECT id
      FROM bookings
      WHERE id = ${reference.id}
      FOR UPDATE
    `;

    const booking = await tx.bookings.findUnique({
      where: { id: reference.id },
      select: {
        id: true,
        room_id: true,
        check_in: true,
        check_out: true,
        booking_status: true,
        payment_status: true,
      },
    });

    if (!booking) {
      throw new AdminBookingNotFoundError();
    }

    const transitions: Record<string, AdminBookingStatus[]> = {
      pending: ["confirmed", "cancelled"],
      confirmed: ["checked_in", "cancelled"],
      checked_in: ["checked_out"],
      checked_out: [],
      cancelled: [],
    };

    if (!booking.booking_status || !transitions[booking.booking_status]) {
      throw new AdminBookingTransitionError(
        "Status booking ini tidak dapat diubah."
      );
    }

    if (!transitions[booking.booking_status].includes(nextStatus)) {
      throw new AdminBookingTransitionError(
        "Perubahan status booking tersebut tidak diizinkan."
      );
    }

    if (
      ["confirmed", "checked_in", "checked_out"].includes(nextStatus) &&
      booking.payment_status !== "paid"
    ) {
      throw new AdminBookingTransitionError(
        "Booking harus lunas sebelum dapat dikonfirmasi atau diproses untuk check-in."
      );
    }

    if (
      nextStatus === "cancelled" &&
      !["unpaid", "refunded"].includes(booking.payment_status ?? "")
    ) {
      throw new AdminBookingTransitionError(
        "Booking lunas tidak dapat dibatalkan sebelum proses refund tersedia."
      );
    }

    if (["confirmed", "checked_in"].includes(nextStatus)) {
      const conflictingBooking = await tx.bookings.findFirst({
        where: {
          id: { not: booking.id },
          room_id: booking.room_id,
          check_in: { lt: booking.check_out },
          check_out: { gt: booking.check_in },
          OR: [
            {
              booking_status: {
                in: ["pending", "confirmed", "checked_in"],
              },
            },
            { booking_status: null },
          ],
        },
        select: { id: true },
      });

      if (conflictingBooking) {
        throw new AdminBookingConflictError();
      }
    }

    const updated = await tx.bookings.update({
      where: { id: booking.id },
      data: { booking_status: nextStatus },
      select: {
        booking_code: true,
        booking_status: true,
      },
    });

    return {
      bookingCode: updated.booking_code,
      bookingStatus: updated.booking_status,
    };
  });
}
