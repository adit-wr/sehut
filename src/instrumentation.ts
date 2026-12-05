export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (!process.env.DATABASE_URL) return;

  try {
    const { ensureSchema } = await import("./lib/ensure-schema");
    await ensureSchema();
    console.log("[schema] Database siap.");
  } catch (err) {
    console.error("[schema] Gagal menyiapkan database:", err);
  }
}
