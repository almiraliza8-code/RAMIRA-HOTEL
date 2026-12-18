ALTER TABLE users
  MODIFY COLUMN role enum('admin','petugas','manager','customer')
    COLLATE utf8mb4_unicode_ci NOT NULL;
