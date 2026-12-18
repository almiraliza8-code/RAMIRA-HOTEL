ALTER TABLE payments
  MODIFY COLUMN payment_method
    enum('cash','transfer','qris','debit','credit')
    COLLATE utf8mb4_unicode_ci NOT NULL,
  DROP INDEX idx_payment_gateway_transaction,
  DROP COLUMN snap_token,
  DROP COLUMN redirect_url,
  DROP COLUMN gateway_transaction_id,
  DROP COLUMN gateway_status;
