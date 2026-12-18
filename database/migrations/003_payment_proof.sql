ALTER TABLE payments
  ADD COLUMN proof_file varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL
  AFTER notes;
