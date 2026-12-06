import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

function csvCell(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const HEADER = [
  "tanggal",
  "gym",
  "kalori",
  "protein_g",
  "karbo_g",
  "lemak_g",
  "berat_badan_kg",
  "tidur_malam_menit",
  "tidur_siang_menit",
  "olahraga_menit",
  "makanan",
  "tidur",
  "olahraga",
  "catatan_workout",
  "catatan_harian",
];

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      username: true,
      weighIns: { orderBy: { tanggal: "asc" } },
      dailyLogs: {
        orderBy: { tanggal: "asc" },
        include: {
          entries: { orderBy: { createdAt: "asc" } },
          sleeps: { orderBy: { mulai: "asc" } },
          activities: { orderBy: { createdAt: "asc" } },
          weighIn: true,
        },
      },
    },
  });

  if (!data) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Berat badan per tanggal (termasuk tanggal yang hanya punya timbangan)
  const bbPerTanggal = new Map<string, number>();
  for (const w of data.weighIns) bbPerTanggal.set(w.tanggal, w.bbKg);

  const tanggalSet = new Set<string>([
    ...data.dailyLogs.map((l) => l.tanggal),
    ...bbPerTanggal.keys(),
  ]);

  const rows = Array.from(tanggalSet)
    .sort()
    .map((tanggal) => {
      const log = data.dailyLogs.find((l) => l.tanggal === tanggal);
      const entries = log?.entries ?? [];
      const sleeps = log?.sleeps ?? [];
      const activities = log?.activities ?? [];

      const total = entries.reduce(
        (acc, e) => ({
          kalori: acc.kalori + e.kalori,
          protein: acc.protein + e.protein,
          karbo: acc.karbo + e.karbo,
          lemak: acc.lemak + e.lemak,
        }),
        { kalori: 0, protein: 0, karbo: 0, lemak: 0 }
      );

      const tidurMalam = sleeps
        .filter((s) => s.tipe !== "SIANG")
        .reduce((acc, s) => acc + s.durasiMenit, 0);
      const tidurSiang = sleeps
        .filter((s) => s.tipe === "SIANG")
        .reduce((acc, s) => acc + s.durasiMenit, 0);
      const olahragaMenit = activities.reduce((acc, a) => acc + a.durasiMenit, 0);

      return [
        tanggal,
        log?.isGym ? "Ya" : "Tidak",
        Math.round(total.kalori),
        Math.round(total.protein * 10) / 10,
        Math.round(total.karbo * 10) / 10,
        Math.round(total.lemak * 10) / 10,
        log?.weighIn?.bbKg ?? bbPerTanggal.get(tanggal) ?? "",
        tidurMalam,
        tidurSiang,
        olahragaMenit,
        entries
          .map(
            (e) =>
              `${e.namaSnapshot} (${Math.round(e.kalori)} kkal; P ${Math.round(e.protein)} K ${Math.round(e.karbo)} L ${Math.round(e.lemak)})`
          )
          .join(" | "),
        sleeps
          .map(
            (s) =>
              `${s.tipe === "SIANG" ? "Siang" : "Malam"} ${s.mulai.replace("T", " ")} → ${s.bangun.replace("T", " ")} (${s.durasiMenit} mnt)`
          )
          .join(" | "),
        activities
          .map((a) => `${a.nama} ${a.durasiMenit} mnt (${a.intensitas})`)
          .join(" | "),
        log?.catatanWorkout ?? "",
        log?.catatan ?? "",
      ]
        .map(csvCell)
        .join(",");
    });

  // BOM agar Excel membaca UTF-8 dengan benar
  const csv = "\uFEFF" + [HEADER.join(","), ...rows].join("\r\n") + "\r\n";

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sehut-export-${data.username}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
