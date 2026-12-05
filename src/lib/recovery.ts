import { createHash, randomInt } from "node:crypto";

// Tanpa huruf/angka yang mudah tertukar (0/O, 1/I/L)
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function normalizeRecoveryCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function hashRecoveryCode(code: string): string {
  return createHash("sha256")
    .update(normalizeRecoveryCode(code))
    .digest("hex");
}

function randomBlock(length: number): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += ALPHABET[randomInt(ALPHABET.length)];
  }
  return out;
}

/** Membuat kode pemulihan sekali pakai, format XXXX-XXXX-XXXX. */
export function generateRecoveryCodes(count = 8): string[] {
  return Array.from(
    { length: count },
    () => `${randomBlock(4)}-${randomBlock(4)}-${randomBlock(4)}`
  );
}
