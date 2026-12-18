CREATE DATABASE IF NOT EXISTS hotel_booking
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE hotel_booking;

CREATE TABLE IF NOT EXISTS users (
  id int NOT NULL AUTO_INCREMENT,
  username varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  email varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  password_hash varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  full_name varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  role enum('admin','petugas','manager','customer') COLLATE utf8mb4_unicode_ci NOT NULL,
  status enum('active','inactive') COLLATE utf8mb4_unicode_ci DEFAULT 'active',
  created_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY username (username),
  UNIQUE KEY email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS guests (
  id int NOT NULL AUTO_INCREMENT,
  full_name varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  email varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  phone varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  identity_number varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  address text COLLATE utf8mb4_unicode_ci,
  created_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS room_types (
  id int NOT NULL AUTO_INCREMENT,
  type_name varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  description text COLLATE utf8mb4_unicode_ci,
  base_price decimal(12,2) NOT NULL,
  capacity int NOT NULL,
  created_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY type_name (type_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rooms (
  id int NOT NULL AUTO_INCREMENT,
  room_number varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  room_type_id int DEFAULT NULL,
  room_type varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  price decimal(12,2) NOT NULL,
  capacity int NOT NULL,
  description text COLLATE utf8mb4_unicode_ci,
  status enum('available','occupied','maintenance') COLLATE utf8mb4_unicode_ci DEFAULT 'available',
  created_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY room_number (room_number),
  KEY fk_rooms_room_type (room_type_id),
  CONSTRAINT fk_rooms_room_type FOREIGN KEY (room_type_id) REFERENCES room_types (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS facilities (
  id int NOT NULL AUTO_INCREMENT,
  name varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  description varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  created_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY facility_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hotel_facilities (
  id int NOT NULL AUTO_INCREMENT,
  name varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  description varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  image_url varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY hotel_facility_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS room_facilities (
  room_id int NOT NULL,
  facility_id int NOT NULL,
  PRIMARY KEY (room_id, facility_id),
  KEY fk_room_facilities_facility (facility_id),
  CONSTRAINT fk_room_facilities_facility FOREIGN KEY (facility_id) REFERENCES facilities (id) ON DELETE CASCADE,
  CONSTRAINT fk_room_facilities_room FOREIGN KEY (room_id) REFERENCES rooms (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bookings (
  id int NOT NULL AUTO_INCREMENT,
  booking_code varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  guest_id int NOT NULL,
  room_id int NOT NULL,
  user_id int DEFAULT NULL,
  guest_count int NOT NULL DEFAULT 1,
  check_in date NOT NULL,
  check_out date NOT NULL,
  total_nights int NOT NULL,
  total_price decimal(12,2) NOT NULL,
  booking_status enum('pending','confirmed','checked_in','checked_out','cancelled') COLLATE utf8mb4_unicode_ci DEFAULT 'pending',
  payment_status enum('unpaid','paid','refunded') COLLATE utf8mb4_unicode_ci DEFAULT 'unpaid',
  notes text COLLATE utf8mb4_unicode_ci,
  created_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY booking_code (booking_code),
  KEY fk_booking_guest (guest_id),
  KEY fk_booking_room (room_id),
  KEY fk_booking_user (user_id),
  CONSTRAINT fk_booking_guest FOREIGN KEY (guest_id) REFERENCES guests (id),
  CONSTRAINT fk_booking_room FOREIGN KEY (room_id) REFERENCES rooms (id),
  CONSTRAINT fk_booking_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payments (
  id int NOT NULL AUTO_INCREMENT,
  booking_id int NOT NULL,
  payment_code varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  amount decimal(12,2) NOT NULL,
  payment_method enum('cash','transfer','qris','debit','credit') COLLATE utf8mb4_unicode_ci NOT NULL,
  payment_status enum('pending','success','failed','refunded') COLLATE utf8mb4_unicode_ci DEFAULT 'pending',
  payment_date datetime DEFAULT NULL,
  verified_by int DEFAULT NULL,
  notes text COLLATE utf8mb4_unicode_ci,
  proof_file varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  created_at timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY payment_code (payment_code),
  KEY fk_payment_booking (booking_id),
  KEY fk_payment_user (verified_by),
  CONSTRAINT fk_payment_booking FOREIGN KEY (booking_id) REFERENCES bookings (id),
  CONSTRAINT fk_payment_user FOREIGN KEY (verified_by) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
