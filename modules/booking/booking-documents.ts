type PersistedPaymentReceipt = {
  receipt_number: string;
  booking_code: string;
  guest_name: string;
  guest_email: string;
  room_number: string;
  room_type: string;
  guest_count: number;
  check_in: Date;
  check_out: Date;
  total_nights: number;
  payment_method: string;
  amount: { toString(): string };
  paid_at: Date;
};

type PersistedHotelCard = {
  card_number: string;
  booking_code: string;
  guest_name: string;
  room_number: string;
  room_type: string;
  guest_count: number;
  check_in: Date;
  check_out: Date;
  status: string;
};

function toDateOnly(value: Date) {
  return value.toISOString().slice(0, 10);
}

export function mapBookingDocuments(
  receipt: PersistedPaymentReceipt | null,
  hotelCard: PersistedHotelCard | null
) {
  return {
    receipt: receipt
      ? {
          receiptNumber: receipt.receipt_number,
          bookingCode: receipt.booking_code,
          guestName: receipt.guest_name,
          guestEmail: receipt.guest_email,
          roomNumber: receipt.room_number,
          roomType: receipt.room_type,
          guestCount: receipt.guest_count,
          checkIn: toDateOnly(receipt.check_in),
          checkOut: toDateOnly(receipt.check_out),
          totalNights: receipt.total_nights,
          method: receipt.payment_method,
          amount: Number(receipt.amount.toString()),
          paidAt: receipt.paid_at.toISOString(),
        }
      : null,
    hotelCard: hotelCard
      ? {
          cardNumber: hotelCard.card_number,
          bookingCode: hotelCard.booking_code,
          guestName: hotelCard.guest_name,
          roomNumber: hotelCard.room_number,
          roomType: hotelCard.room_type,
          guestCount: hotelCard.guest_count,
          checkIn: toDateOnly(hotelCard.check_in),
          checkOut: toDateOnly(hotelCard.check_out),
          status: hotelCard.status,
        }
      : null,
  };
}
