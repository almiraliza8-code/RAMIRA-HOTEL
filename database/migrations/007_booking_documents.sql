CREATE TABLE IF NOT EXISTS payment_receipts (
  id int NOT NULL AUTO_INCREMENT,
  booking_id int NOT NULL,
  payment_id int NOT NULL,
  receipt_number varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  booking_code varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  guest_name varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  guest_email varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  room_number varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  room_type varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  guest_count int NOT NULL,
  check_in date NOT NULL,
  check_out date NOT NULL,
  total_nights int NOT NULL,
  payment_method varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  amount decimal(12,2) NOT NULL,
  paid_at datetime NOT NULL,
  issued_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_payment_receipt_booking (booking_id),
  UNIQUE KEY uq_payment_receipt_payment (payment_id),
  UNIQUE KEY uq_payment_receipt_number (receipt_number),
  CONSTRAINT fk_payment_receipt_booking FOREIGN KEY (booking_id) REFERENCES bookings (id),
  CONSTRAINT fk_payment_receipt_payment FOREIGN KEY (payment_id) REFERENCES payments (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hotel_cards (
  id int NOT NULL AUTO_INCREMENT,
  booking_id int NOT NULL,
  payment_id int NOT NULL,
  card_number varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  booking_code varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  guest_name varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  room_number varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  room_type varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  guest_count int NOT NULL,
  check_in date NOT NULL,
  check_out date NOT NULL,
  status varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'valid',
  issued_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_hotel_card_booking (booking_id),
  UNIQUE KEY uq_hotel_card_payment (payment_id),
  UNIQUE KEY uq_hotel_card_number (card_number),
  CONSTRAINT fk_hotel_card_booking FOREIGN KEY (booking_id) REFERENCES bookings (id),
  CONSTRAINT fk_hotel_card_payment FOREIGN KEY (payment_id) REFERENCES payments (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO payment_receipts (
  booking_id,
  payment_id,
  receipt_number,
  booking_code,
  guest_name,
  guest_email,
  room_number,
  room_type,
  guest_count,
  check_in,
  check_out,
  total_nights,
  payment_method,
  amount,
  paid_at
)
SELECT
  b.id,
  p.id,
  p.payment_code,
  b.booking_code,
  g.full_name,
  g.email,
  r.room_number,
  r.room_type,
  b.guest_count,
  b.check_in,
  b.check_out,
  b.total_nights,
  p.payment_method,
  p.amount,
  COALESCE(p.payment_date, p.created_at, CURRENT_TIMESTAMP)
FROM bookings b
JOIN payments p ON p.booking_id = b.id
JOIN guests g ON g.id = b.guest_id
JOIN rooms r ON r.id = b.room_id
WHERE b.payment_status = 'paid'
  AND p.payment_status = 'success'
  AND p.id = (
    SELECT successful.id
    FROM payments successful
    WHERE successful.booking_id = b.id
      AND successful.payment_status = 'success'
    ORDER BY COALESCE(successful.payment_date, successful.created_at) DESC,
      successful.id DESC
    LIMIT 1
  )
  AND NOT EXISTS (
    SELECT 1 FROM payment_receipts existing WHERE existing.booking_id = b.id
  );

INSERT INTO hotel_cards (
  booking_id,
  payment_id,
  card_number,
  booking_code,
  guest_name,
  room_number,
  room_type,
  guest_count,
  check_in,
  check_out
)
SELECT
  b.id,
  receipt.payment_id,
  CONCAT('CARD-', b.booking_code),
  b.booking_code,
  g.full_name,
  r.room_number,
  r.room_type,
  b.guest_count,
  b.check_in,
  b.check_out
FROM bookings b
JOIN guests g ON g.id = b.guest_id
JOIN rooms r ON r.id = b.room_id
JOIN payment_receipts receipt ON receipt.booking_id = b.id
WHERE b.payment_status = 'paid'
  AND NOT EXISTS (
    SELECT 1 FROM hotel_cards existing WHERE existing.booking_id = b.id
  );
