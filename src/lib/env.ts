/**
 * Pusat pembacaan environment variable.
 * Nilai dibaca saat dipanggil (lazy) agar aman saat proses build.
 */

function baca(nama: string): string | undefined {
  const value = process.env[nama]?.trim();
  return value ? value : undefined;
}

export function databaseUrl(): string | undefined {
  const url = baca("DATABASE_URL");
  if (!url) return undefined;
  if (/@host[:/]/.test(url) || url.includes("user:password@")) {
    console.error(
      "[env] DATABASE_URL masih berisi contoh/placeholder. Isi dengan connection string database yang sebenarnya."
    );
  }
  return url;
}

export function authSecret(): string {
  const secret = baca("AUTH_SECRET");
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET tidak valid atau belum diatur di .env");
  }
  return secret;
}

export function adminUsername(): string {
  return (baca("ADMIN_USERNAME") ?? "").toLowerCase();
}

export function adminPassword(): string {
  return baca("ADMIN_PASSWORD") ?? "";
}

export function geminiConfig(): { apiKey?: string; model: string } {
  return {
    apiKey: baca("GEMINI_API_KEY"),
    model: baca("GEMINI_MODEL") ?? "gemini-3.5-flash-lite",
  };
}
