import { execSync } from "node:child_process";

// Koneksi direct (non-pooling) lebih aman untuk operasi skema.
// Neon/Vercel biasanya menyediakan salah satu dari variable berikut.
const directUrl = (
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.STORAGE_URL_NON_POOLING ||
  process.env.POSTGRES_URL ||
  process.env.DATABASE_URL ||
  ""
).trim();

const isRealPostgres =
  /^postgres(ql)?:\/\//.test(directUrl) &&
  !/@host[:/]/.test(directUrl) &&
  !directUrl.includes("user:password@");

if (!isRealPostgres) {
  console.log(
    "[db-sync] DATABASE_URL belum diisi/placeholder, sinkronisasi skema dilewati."
  );
  process.exit(0);
}

try {
  console.log("[db-sync] Menyinkronkan skema database...");
  execSync("npx prisma db push --skip-generate", {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: directUrl },
  });
  console.log("[db-sync] Skema database tersinkron.");
} catch {
  console.error("[db-sync] Gagal menyinkronkan skema database.");
  process.exit(1);
}
