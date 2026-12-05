import { execSync } from "node:child_process";

function run(command) {
  execSync(command, { stdio: "inherit" });
}

run("npx prisma generate");

const url = (process.env.DATABASE_URL || "").trim();
const isRealPostgres =
  /^postgres(ql)?:\/\//.test(url) &&
  !/@host[:/]/.test(url) &&
  !url.includes("user:password@");

if (isRealPostgres) {
  console.log("[postinstall] DATABASE_URL valid, menerapkan migrasi...");
  run("npx prisma migrate deploy");
} else {
  console.log(
    "[postinstall] DATABASE_URL belum diisi/placeholder, migrate deploy dilewati."
  );
}
