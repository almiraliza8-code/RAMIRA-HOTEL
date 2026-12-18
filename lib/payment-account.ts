export interface PaymentAccount {
  bankName: string;
  accountName: string;
  accountNumber: string;
}

export function getPaymentAccount(): PaymentAccount | null {
  const bankName = process.env.PAYMENT_BANK_NAME?.trim();
  const accountName = process.env.PAYMENT_ACCOUNT_NAME?.trim();
  const accountNumber = process.env.PAYMENT_ACCOUNT_NUMBER?.trim();

  if (!bankName || !accountName || !accountNumber) {
    return null;
  }

  return {
    bankName,
    accountName,
    accountNumber,
  };
}
