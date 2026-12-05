import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { addDays, diffDays } from "@/lib/calc";
import { getUserToday } from "@/lib/timezone";

function seninDariTanggal(tanggal: string): string {
  const [y, m, d] = tanggal.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay(); // 0 = Minggu
  const selisih = day === 0 ? -6 : 1 - day;
  return addDays(tanggal, selisih);
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const today = await getUserToday();
    const start30 = addDays(today, -29);

    const [profile, logs, weighIns] = await Promise.all([
      prisma.profile.findUnique({ where: { userId: user.id } }),
      prisma.dailyLog.findMany({
        where: {
          userId: user.id,
          tanggal: { gte: start30, lte: today },
        },
        include: { entries: true, sleeps: true, activities: true, weighIn: true },
        orderBy: { tanggal: "asc" },
      }),
      prisma.weighIn.findMany({
        where: { userId: user.id },
        orderBy: { tanggal: "asc" },
      }),
    ]);

    if (!profile) {
      return NextResponse.json({ error: "Profil belum diisi" }, { status: 400 });
    }

    const daily = logs.map((log) => {
      const totals = log.entries.reduce(
        (acc, e) => ({
          kalori: acc.kalori + e.kalori,
          protein: acc.protein + e.protein,
          karbo: acc.karbo + e.karbo,
          lemak: acc.lemak + e.lemak,
        }),
        { kalori: 0, protein: 0, karbo: 0, lemak: 0 }
      );
      const tidurMenit = log.sleeps.reduce((acc, s) => acc + s.durasiMenit, 0);
      const olahragaMenit = log.activities.reduce(
        (acc, a) => acc + a.durasiMenit,
        0
      );
      const tidurMalamMenit = log.sleeps
        .filter((s) => s.tipe !== "SIANG")
        .reduce((acc, s) => acc + s.durasiMenit, 0);
      const tidurSiangMenit = log.sleeps
        .filter((s) => s.tipe === "SIANG")
        .reduce((acc, s) => acc + s.durasiMenit, 0);
      return {
        tanggal: log.tanggal,
        kalori: Math.round(totals.kalori),
        protein: Math.round(totals.protein),
        karbo: Math.round(totals.karbo),
        lemak: Math.round(totals.lemak),
        isGym: log.isGym,
        jumlahMakanan: log.entries.length,
        bbKg: log.weighIn?.bbKg ?? null,
        tidurMenit,
        tidurMalamMenit,
        tidurSiangMenit,
        jumlahTidur: log.sleeps.length,
        olahragaMenit,
        jumlahOlahraga: log.activities.length,
      };
    });

    const byWeek = new Map<
      string,
      {
        senin: string;
        hari: number;
        kaloriTotal: number;
        proteinTotal: number;
        hariGym: number;
        bbList: number[];
        tidurTotal: number;
        tidurHari: number;
        olahragaTotal: number;
      }
    >();
    for (const d of daily) {
      const senin = seninDariTanggal(d.tanggal);
      const current =
        byWeek.get(senin) ??
        {
          senin,
          hari: 0,
          kaloriTotal: 0,
          proteinTotal: 0,
          hariGym: 0,
          bbList: [],
          tidurTotal: 0,
          tidurHari: 0,
          olahragaTotal: 0,
        };
      current.hari += 1;
      current.kaloriTotal += d.kalori;
      current.proteinTotal += d.protein;
      if (d.isGym) current.hariGym += 1;
      if (d.bbKg !== null) current.bbList.push(d.bbKg);
      current.olahragaTotal += d.olahragaMenit;
      if (d.tidurMenit > 0) {
        current.tidurTotal += d.tidurMenit;
        current.tidurHari += 1;
      }
      byWeek.set(senin, current);
    }

    const weekly = Array.from(byWeek.values())
      .map((w) => ({
        senin: w.senin,
        rataKalori: w.hari ? Math.round(w.kaloriTotal / w.hari) : 0,
        rataProtein: w.hari ? Math.round(w.proteinTotal / w.hari) : 0,
        hariGym: w.hariGym,
        bbTerakhir: w.bbList.length ? w.bbList[w.bbList.length - 1] : null,
        jumlahTimbangan: w.bbList.length,
        rataTidurMenit: w.tidurHari ? Math.round(w.tidurTotal / w.tidurHari) : 0,
        totalOlahragaMenit: w.olahragaTotal,
      }))
      .sort((a, b) => a.senin.localeCompare(b.senin));

    const sortedWeighIns = weighIns.map((w) => ({
      tanggal: w.tanggal,
      bbKg: w.bbKg,
    }));
    const bbTerbaru = sortedWeighIns.length
      ? sortedWeighIns[sortedWeighIns.length - 1]
      : null;
    const hariSejakTimbang = bbTerbaru
      ? diffDays(bbTerbaru.tanggal, today)
      : null;

    const semuaTidur = logs
      .flatMap((log) => log.sleeps)
      .sort((a, b) => a.bangun.localeCompare(b.bangun));
    const tidurTerakhir = semuaTidur.length
      ? semuaTidur[semuaTidur.length - 1]
      : null;
    const hariTidur = daily.filter((d) => d.tidurMenit > 0);
    const rataTidurMenit = hariTidur.length
      ? Math.round(
          hariTidur.reduce((acc, d) => acc + d.tidurMenit, 0) / hariTidur.length
        )
      : 0;

    const todayLog = daily.find((d) => d.tanggal === today);
    const pengingat: string[] = [];
    if (!todayLog || todayLog.jumlahMakanan === 0) {
      pengingat.push("Belum ada makanan tercatat hari ini. Yuk isi log harian.");
    }
    if (todayLog?.isGym && todayLog.bbKg === null) {
      pengingat.push("Kamu gym hari ini — jangan lupa isi berat badan di timbangan gym.");
    }
    if (hariSejakTimbang === null) {
      pengingat.push("Belum ada data berat badan. Timbang saat gym pertama kali.");
    }
    if (todayLog && todayLog.jumlahTidur === 0) {
      pengingat.push("Belum ada catatan tidur untuk hari ini. Isi jam tidur & bangunmu.");
    }
    if (tidurTerakhir && tidurTerakhir.durasiMenit < 360) {
      pengingat.push("Tidur terakhir kurang dari 6 jam. Usahakan istirahat cukup.");
    }
    if (hariSejakTimbang !== null && hariSejakTimbang >= 7 && !todayLog?.isGym) {
      pengingat.push(
        `Sudah ${hariSejakTimbang} hari belum timbang. Saat gym nanti, isi BB ya.`
      );
    }

    return NextResponse.json({
      today,
      profile: {
        goal: profile.goal,
        targetKalori: profile.targetKalori,
        targetProteinG: profile.targetProteinG,
        targetKarboG: profile.targetKarboG,
        targetLemakG: profile.targetLemakG,
        bbAwalKg: profile.bbAwalKg,
      },
      daily,
      weekly,
      weighIns: sortedWeighIns.slice(-60),
      bbTerbaru,
      hariSejakTimbang,
      tidurTerakhir: tidurTerakhir
        ? {
            mulai: tidurTerakhir.mulai,
            bangun: tidurTerakhir.bangun,
            durasiMenit: tidurTerakhir.durasiMenit,
            tipe: tidurTerakhir.tipe,
          }
        : null,
      rataTidurMenit,
      pengingat,
    });
  } catch (err) {
    console.error("Dashboard error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memuat dashboard" },
      { status: 500 }
    );
  }
}
