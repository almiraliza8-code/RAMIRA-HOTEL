ALTER TABLE bookings
  MODIFY COLUMN user_id int DEFAULT NULL,
  ADD COLUMN guest_count int NOT NULL DEFAULT 1 AFTER user_id;
