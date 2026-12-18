
import { createHash, timingSafeEqual } from "node:crypto";
import argon2 from "argon2";

// Mengubah password menjadi hash Argon2id
export async function hashPassword(password: string) {
  return await argon2.hash(password, {
    type: argon2.argon2id,
  });
}

export async function verifyPasswordAndUpgrade(
  password: string,
  hashedPassword: string
): Promise<{ matches: boolean; upgradedHash: string | null }> {
  if (hashedPassword.startsWith("$argon2id$")) {
    return {
      matches: await argon2.verify(hashedPassword, password),
      upgradedHash: null,
    };
  }

  if (/^[a-fA-F0-9]{32}$/.test(hashedPassword)) {
    const storedDigest = Buffer.from(hashedPassword, "hex");
    const submittedDigest = createHash("md5").update(password, "utf8").digest();
    const matches = timingSafeEqual(storedDigest, submittedDigest);

    return {
      matches,
      upgradedHash: matches ? await hashPassword(password) : null,
    };
  }

  return { matches: false, upgradedHash: null };
}
