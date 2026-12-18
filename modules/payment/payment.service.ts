import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { mapBookingDocuments } from "@/modules/booking/booking-documents";

export class BookingForPaymentNotFoundError extends Error {
  constructor() {
    super("Booking tidak ditemukan.");
    this.name = "BookingForPaymentNotFoundError";
  }
}

export class BookingNotPayableError extends Error {
  constructor() {
    super("Booking ini tidak dapat menerima pembayaran.");
    this.name = "BookingNotPayableError";
  }
}

export class PaymentProofAlreadySubmittedError extends Error {
  constructor() {
    super("Bukti pembayaran sudah dikirim dan menunggu verifikasi.");
    this.name = "PaymentProofAlreadySubmittedError";
  }
}

export class AdminPaymentNotFoundError extends Error {
  constructor() {
    super("Pembayaran tidak ditemukan.");
    this.name = "AdminPaymentNotFoundError";
  }
}

export class PaymentNotReviewableError extends Error {
  constructor() {
    super("Pembayaran ini tidak lagi menunggu verifikasi.");
    this.name = "PaymentNotReviewableError";
  }
}

export class BookingNotPayableByAdminError extends Error {
  constructor() {
    super("Booking tidak dapat ditandai lunas.");
    this.name = "BookingNotPayableByAdminError";
  }
}

export class PaymentAmountMismatchError extends Error {
  constructor() {
    super("Nominal pembayaran tidak sesuai dengan total booking.");
    this.name = "PaymentAmountMismatchError";
  }
}

export type PaymentReviewDecision = "verify" | "reject";

function createPaymentCode(): string {
  return `PAY-${randomBytes(10).toString("hex").toUpperCase()}`;
}

export async function createTransferPayment(input: {
  bookingCode: string;
  email: string;
  proofFile: string;
}) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT id
      FROM bookings
      WHERE booking_code = ${input.bookingCode}
      FOR UPDATE
    `;

    const booking = await tx.bookings.findFirst({
      where: {
        booking_code: input.bookingCode,
        guests: { is: { email: input.email } },
      },
      select: {
        id: true,
        total_price: true,
        booking_status: true,
        payment_status: true,
      },
    });

    if (!booking) {
      throw new BookingForPaymentNotFoundError();
    }

    if (
      booking.payment_status !== "unpaid" ||
      !["pending", "confirmed"].includes(booking.booking_status ?? "")
    ) {
      throw new BookingNotPayableError();
    }

    const pendingProof = await tx.payments.findFirst({
      where: {
        booking_id: booking.id,
        payment_method: "transfer",
        payment_status: "pending",
        proof_file: { not: null },
      },
      select: { id: true },
    });

    if (pendingProof) {
      throw new PaymentProofAlreadySubmittedError();
    }

    const pendingTransfer = await tx.payments.findFirst({
      where: {
        booking_id: booking.id,
        payment_method: "transfer",
        payment_status: "pending",
      },
      orderBy: [{ created_at: "desc" }, { id: "desc" }],
      select: { id: true },
    });

    const payment = pendingTransfer
      ? await tx.payments.update({
          where: { id: pendingTransfer.id },
          data: { amount: booking.total_price, proof_file: input.proofFile },
          select: { payment_code: true, payment_status: true },
        })
      : await tx.payments.create({
          data: {
            booking_id: booking.id,
            payment_code: createPaymentCode(),
            amount: booking.total_price,
            payment_method: "transfer",
            payment_status: "pending",
            proof_file: input.proofFile,
          },
          select: { payment_code: true, payment_status: true },
        });

    return {
      paymentCode: payment.payment_code,
      status: payment.payment_status,
    };
  });
}

export async function getBookingPaymentDetails(input: {
  bookingCode: string;
  email: string;
}) {
  const booking = await prisma.bookings.findFirst({
    where: {
      booking_code: input.bookingCode,
      guests: {
        is: {
          email: input.email,
        },
      },
    },
    select: {
      id: true,
      booking_code: true,
      guest_count: true,
      check_in: true,
      check_out: true,
      total_nights: true,
      total_price: true,
      booking_status: true,
      payment_status: true,
      guests: {
        select: {
          full_name: true,
          email: true,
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
      rooms: {
        select: {
          room_number: true,
          room_type: true,
        },
      },
      payments: {
        orderBy: [{ created_at: "desc" }, { id: "desc" }],
        take: 1,
        select: {
          payment_code: true,
          payment_method: true,
          payment_status: true,
          proof_file: true,
          payment_date: true,
        },
      },
    },
  });

  if (!booking) {
    return null;
  }

  const pendingProof = await prisma.payments.findFirst({
    where: {
      booking_id: booking.id,
      payment_method: "transfer",
      payment_status: "pending",
      proof_file: { not: null },
    },
    orderBy: [{ created_at: "desc" }, { id: "desc" }],
    select: {
      payment_code: true,
      payment_method: true,
      payment_status: true,
      proof_file: true,
      payment_date: true,
    },
  });
  const latestPayment = pendingProof ?? booking.payments[0] ?? null;
  const canPay =
    booking.payment_status === "unpaid" &&
    ["pending", "confirmed"].includes(booking.booking_status ?? "") &&
    !pendingProof;
  const bookingCode = booking.booking_code;
  const checkIn = booking.check_in.toISOString().slice(0, 10);
  const checkOut = booking.check_out.toISOString().slice(0, 10);
  const totalPrice = Number(booking.total_price.toString());
  const documents = mapBookingDocuments(
    booking.payment_receipts,
    booking.hotel_cards
  );

  return {
    bookingCode,
    guestName: booking.guests.full_name,
    guestCount: booking.guest_count,
    checkIn,
    checkOut,
    totalNights: booking.total_nights,
    totalPrice,
    bookingStatus: booking.booking_status,
    paymentStatus: booking.payment_status,
    room: {
      roomNumber: booking.rooms.room_number,
      type: booking.rooms.room_type,
    },
    latestPayment: latestPayment
      ? {
          paymentCode: latestPayment.payment_code,
          method: latestPayment.payment_method,
          status: latestPayment.payment_status,
          proofSubmitted:
            latestPayment.payment_status === "pending" &&
            Boolean(latestPayment.proof_file),
          paymentDate: latestPayment.payment_date?.toISOString() ?? null,
        }
      : null,
    receipt: documents.receipt,
    hotelCard: documents.hotelCard,
    canPay,
  };
}

export async function getPendingPayments(page: number, limit: number) {
  const where = {
    payment_method: "transfer" as const,
    payment_status: "pending" as const,
    proof_file: { not: null },
  };
  const [payments, total] = await Promise.all([
    prisma.payments.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: [{ created_at: "asc" }, { id: "asc" }],
      select: {
        payment_code: true,
        amount: true,
        created_at: true,
        bookings: {
          select: {
            booking_code: true,
            guest_count: true,
            check_in: true,
            check_out: true,
            booking_status: true,
            guests: {
              select: {
                full_name: true,
                email: true,
              },
            },
            rooms: {
              select: {
                room_number: true,
                room_type: true,
              },
            },
          },
        },
      },
    }),
    prisma.payments.count({ where }),
  ]);

  return {
    total,
    items: payments.map((payment) => ({
      paymentCode: payment.payment_code,
      amount: Number(payment.amount.toString()),
      createdAt: payment.created_at?.toISOString() ?? null,
      booking: {
        bookingCode: payment.bookings.booking_code,
        guestName: payment.bookings.guests.full_name,
        guestEmail: payment.bookings.guests.email,
        roomNumber: payment.bookings.rooms.room_number,
        roomType: payment.bookings.rooms.room_type,
        guestCount: payment.bookings.guest_count,
        checkIn: payment.bookings.check_in.toISOString().slice(0, 10),
        checkOut: payment.bookings.check_out.toISOString().slice(0, 10),
        bookingStatus: payment.bookings.booking_status,
      },
    })),
  };
}

export async function getPaymentProofFile(paymentCode: string) {
  const payment = await prisma.payments.findUnique({
    where: { payment_code: paymentCode },
    select: { proof_file: true },
  });

  return payment?.proof_file ?? null;
}

export async function reviewTransferPayment(input: {
  paymentCode: string;
  staffId: number;
  decision: PaymentReviewDecision;
  notes?: string;
}) {
  return prisma.$transaction(async (tx) => {
    const paymentReference = await tx.payments.findUnique({
      where: { payment_code: input.paymentCode },
      select: {
        id: true,
        booking_id: true,
      },
    });

    if (!paymentReference) {
      throw new AdminPaymentNotFoundError();
    }

    await tx.$queryRaw`
      SELECT id
      FROM payments
      WHERE id = ${paymentReference.id}
      FOR UPDATE
    `;
    await tx.$queryRaw`
      SELECT id
      FROM bookings
      WHERE id = ${paymentReference.booking_id}
      FOR UPDATE
    `;

    const payment = await tx.payments.findUnique({
      where: { id: paymentReference.id },
      select: {
        id: true,
        booking_id: true,
        payment_code: true,
        payment_method: true,
        payment_status: true,
        amount: true,
        proof_file: true,
        bookings: {
          select: {
            booking_code: true,
            total_price: true,
            payment_status: true,
            booking_status: true,
            guest_count: true,
            check_in: true,
            check_out: true,
            total_nights: true,
            guests: {
              select: {
                full_name: true,
                email: true,
              },
            },
            rooms: {
              select: {
                room_number: true,
                room_type: true,
              },
            },
          },
        },
      },
    });

    if (!payment) {
      throw new AdminPaymentNotFoundError();
    }

    if (
      payment.payment_method !== "transfer" ||
      payment.payment_status !== "pending" ||
      !payment.proof_file
    ) {
      throw new PaymentNotReviewableError();
    }

    if (
      input.decision === "verify" &&
      (payment.bookings.payment_status !== "unpaid" ||
        payment.bookings.booking_status === "cancelled")
    ) {
      throw new BookingNotPayableByAdminError();
    }

    const verified = input.decision === "verify";
    if (
      verified &&
      !payment.amount.equals(payment.bookings.total_price)
    ) {
      throw new PaymentAmountMismatchError();
    }
    const paidAt = verified ? new Date() : null;
    const updatedPayment = await tx.payments.update({
      where: { id: payment.id },
      data: {
        payment_status: verified ? "success" : "failed",
        payment_date: paidAt,
        verified_by: input.staffId,
        notes: input.notes?.trim() || null,
      },
      select: {
        payment_code: true,
        payment_status: true,
      },
    });

    let documents: ReturnType<typeof mapBookingDocuments> = {
      receipt: null,
      hotelCard: null,
    };

    if (verified) {
      await tx.bookings.update({
        where: { id: payment.booking_id },
        data: { payment_status: "paid" },
      });

      const { bookings: booking } = payment;
      if (!paidAt) {
        throw new Error("Waktu verifikasi pembayaran tidak tersedia.");
      }

      const receipt = await tx.payment_receipts.create({
        data: {
          booking_id: payment.booking_id,
          payment_id: payment.id,
          receipt_number: payment.payment_code,
          booking_code: booking.booking_code,
          guest_name: booking.guests.full_name,
          guest_email: booking.guests.email,
          room_number: booking.rooms.room_number,
          room_type: booking.rooms.room_type,
          guest_count: booking.guest_count,
          check_in: booking.check_in,
          check_out: booking.check_out,
          total_nights: booking.total_nights,
          payment_method: payment.payment_method,
          amount: payment.amount,
          paid_at: paidAt,
        },
      });

      const hotelCard = await tx.hotel_cards.create({
        data: {
          booking_id: payment.booking_id,
          payment_id: payment.id,
          card_number: `CARD-${booking.booking_code}`,
          booking_code: booking.booking_code,
          guest_name: booking.guests.full_name,
          room_number: booking.rooms.room_number,
          room_type: booking.rooms.room_type,
          guest_count: booking.guest_count,
          check_in: booking.check_in,
          check_out: booking.check_out,
        },
      });

      documents = mapBookingDocuments(receipt, hotelCard);
    }

    return {
      paymentCode: updatedPayment.payment_code,
      paymentStatus: updatedPayment.payment_status,
      bookingCode: payment.bookings.booking_code,
      bookingPaymentStatus: verified ? "paid" : payment.bookings.payment_status,
      documentsIssued: verified,
      documents,
    };
  });
}
