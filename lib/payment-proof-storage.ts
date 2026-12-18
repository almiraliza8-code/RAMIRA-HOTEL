import path from "node:path";

export function getPaymentProofStorageDirectory(): string {
  return process.env.PAYMENT_PROOF_DIR
    ? path.resolve(process.env.PAYMENT_PROOF_DIR)
    : path.join(process.cwd(), ".private", "payment-proofs");
}

export function isPaymentProofFileName(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp|pdf)$/.test(
    value
  );
}
