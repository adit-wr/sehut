import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { addDays, diffDays } from "@/lib/calc";
import { getUserTimeZone, getUserToday } from "@/lib/timezone";

type Mode = "7" | "30" | "month";

function seninDariTanggal(tanggal: string): string {
  const [y, m, d] = tanggal.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay(); // 0 = Minggu
  const selisih = day === 0 ? -6 : 1 - day;
  return addDays(tanggal, selisih);
}

function akhirBulan(tahunBulan: string): string {
  const [y, m] = tahunBulan.split("-").map(Number);
  const hariTerakhir = new Date(y, m, 0).getDate();
  return `${tahunBulan}-${String(hariTerakhir).padStart(2, "0")}`;
}

function bulanDari(date: Date | string, timeZone: string): string {
  const d = typeof date === "string" ? new Date(`${date}T00:00:00Z`) : date;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(d);
  const tahun = parts.find((p) => p.type === "year")?.value;
  const bulan = parts.find((p) => p.type === "month")?.value;
  return `${tahun}-${bulan}`;
}

function daftarBulan(dari: string, sampai: string): string[] {
  const hasil: string[] = [];
  let [y, m] = dari.split("-").map(Number);
  const [sy, sm] = sampai.split("-").map(Number);
  while (y < sy || (y === sy && m <= sm)) {
    hasil.push(`${y}-${String(m).padStart(2, "0")}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return hasil;
}

function labelBulan(tahunBulan: string): string {
  const [y, m] = tahunBulan.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });
}

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const timeZone = await getUserTimeZone();
    const today = await getUserToday();

    const { searchParams } = new URL(req.url);
    const modeParam = searchParams.get("mode");
    const mode: Mode =
      modeParam === "30" ? "30" : modeParam === "month" ? "month" : "7";
    const bulanParam = searchParams.get("month");
    const bulanDipilih =
      bulanParam && /^\d{4}-(0[1-9]|1[0-2])$/.test(bulanParam)
        ? bulanParam
        : today.slice(0, 7);

    let start: string;
    let end: string;
    if (mode === "month") {
      start = `${bulanDipilih}-01`;
      end = akhirBulan(bulanDipilih);
    } else {
      const n = mode === "30" ? 29 : 6;
      start = addDays(today, -n);
      end = today;
    }
    // Jangan pernah menyentuh tanggal masa depan untuk data
    const dataEnd = end > today ? today : end;

    const [profile, logs, weighIns] = await Promise.all([
      prisma.profile.findUnique({ where: { userId: user.id } }),
      prisma.dailyLog.findMany({
        where: {
          userId: user.id,
          tanggal: { gte: start, lte: end },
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
      const adaAktivitasGym = log.activities.some(
        (a) => a.nama.trim().toLowerCase() === "gym"
      );
      const sesiOlahraga =
        log.activities.length + (log.isGym && !adaAktivitasGym ? 1 : 0);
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
        sesiOlahraga,
        jumlahOlahraga: log.activities.length,
      };
    });

    // Tanggal tanpa log sama sekali (untuk notifikasi)
    const tanggalAdaLog = new Set(logs.map((l) => l.tanggal));
    const tanggalKosong: string[] = [];
    for (let t = start; t <= dataEnd; t = addDays(t, 1)) {
      if (!tanggalAdaLog.has(t)) tanggalKosong.push(t);
    }
    const hariBerlaku = diffDays(start, dataEnd) + 1;
    const hariTerisi = logs.length;

    const periode = daily.filter((d) => d.tanggal >= start && d.tanggal <= end);
    const totalKalori = Math.round(
      periode.reduce((acc, d) => acc + d.kalori, 0)
    );
    const totalProtein = Math.round(
      periode.reduce((acc, d) => acc + d.protein, 0)
    );
    const totalOlahragaMenit = periode.reduce(
      (acc, d) => acc + d.olahragaMenit,
      0
    );
    const totalSesiOlahraga = periode.reduce(
      (acc, d) => acc + d.sesiOlahraga,
      0
    );
    const hariOlahraga = periode.filter((d) => d.sesiOlahraga > 0).length;
    const hariTidur = periode.filter((d) => d.tidurMenit > 0);
    const rataTidurPeriode = hariTidur.length
      ? Math.round(
          hariTidur.reduce((acc, d) => acc + d.tidurMenit, 0) / hariTidur.length
        )
      : 0;

    // Rata-rata nyata dari hari yang tercatat (denominator = hari terisi)
    const rataKalori = hariTerisi
      ? Math.round(totalKalori / hariBerlaku)
      : 0;
    const rataKaloriPerHariTercatat = hariTerisi
      ? Math.round(totalKalori / hariTerisi)
      : 0;
    const rataProteinPerHariTercatat = hariTerisi
      ? Math.round(totalProtein / hariTerisi)
      : 0;
    const rataOlahragaPerHariTercatat = hariTerisi
      ? Math.round(totalOlahragaMenit / hariTerisi)
      : 0;
    const totalTidurMenit = periode.reduce((acc, d) => acc + d.tidurMenit, 0);

    const byWeek = new Map<
      string,
      {
        senin: string;
        hari: number;
        kaloriTotal: number;
        proteinTotal: number;
        sesiOlahraga: number;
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
          sesiOlahraga: 0,
          bbList: [],
          tidurTotal: 0,
          tidurHari: 0,
          olahragaTotal: 0,
        };
      current.hari += 1;
      current.kaloriTotal += d.kalori;
      current.proteinTotal += d.protein;
      current.sesiOlahraga += d.sesiOlahraga;
      if (d.bbKg !== null) current.bbList.push(d.bbKg);
      current.olahragaTotal += d.olahragaMenit;
      if (d.tidurMenit > 0) {
        current.tidurTotal += d.tidurMenit;
        current.tidurHari += 1;
      }
      byWeek.set(senin, current);
    }

    // Minggu terbaru di paling atas
    const weekly = Array.from(byWeek.values())
      .map((w) => ({
        senin: w.senin,
        hariTerisi: w.hari,
        rataKalori: w.hari ? Math.round(w.kaloriTotal / w.hari) : 0,
        rataProtein: w.hari ? Math.round(w.proteinTotal / w.hari) : 0,
        sesiOlahraga: w.sesiOlahraga,
        bbTerakhir: w.bbList.length ? w.bbList[w.bbList.length - 1] : null,
        jumlahTimbangan: w.bbList.length,
        rataTidurMenit: w.tidurHari ? Math.round(w.tidurTotal / w.tidurHari) : 0,
        totalOlahragaMenit: w.olahragaTotal,
      }))
      .sort((a, b) => b.senin.localeCompare(a.senin));

    const semuaWeighIn = weighIns.map((w) => ({
      tanggal: w.tanggal,
      bbKg: w.bbKg,
    }));
    const weighInPeriode = semuaWeighIn.filter(
      (w) => w.tanggal >= start && w.tanggal <= end
    );
    const bbTerbaru = semuaWeighIn.length
      ? semuaWeighIn[semuaWeighIn.length - 1]
      : null;

    const semuaTidur = logs
      .flatMap((log) => log.sleeps)
      .sort((a, b) => a.bangun.localeCompare(b.bangun));
    const tidurTerakhir = semuaTidur.length
      ? semuaTidur[semuaTidur.length - 1]
      : null;

    // Bulan yang tersedia: dari data paling awal sampai bulan berjalan
    const kandidatAwal = [
      bulanDari(profile.createdAt, timeZone),
      ...(logs.length ? [bulanDari(logs[0].tanggal, timeZone)] : []),
      ...(semuaWeighIn.length
        ? [bulanDari(semuaWeighIn[0].tanggal, timeZone)]
        : []),
    ].sort();
    const bulanTersedia = daftarBulan(
      kandidatAwal[0] ?? today.slice(0, 7),
      today.slice(0, 7)
    ).reverse();

    const todayLog = daily.find((d) => d.tanggal === today);
    const pengingat: string[] = [];
    if (!todayLog || todayLog.jumlahMakanan === 0) {
      pengingat.push("Belum ada makanan tercatat hari ini. Yuk isi log harian.");
    }
    if (todayLog && todayLog.jumlahTidur === 0) {
      pengingat.push("Belum ada catatan tidur untuk hari ini. Isi jam tidur & bangunmu.");
    }
    if (tidurTerakhir && tidurTerakhir.durasiMenit < 360) {
      pengingat.push("Tidur terakhir kurang dari 6 jam. Usahakan istirahat cukup.");
    }

    const kaloriHariIni = todayLog?.kalori ?? 0;
    const target = profile.targetKalori;
    if (todayLog && kaloriHariIni > 0) {
      const selisih = kaloriHariIni - target;
      if (profile.goal === "BULKING") {
        if (selisih < 0) {
          pengingat.push(
            `Kalori hari ini ${kaloriHariIni} kkal, kurang ${-selisih} kkal dari target bulking (${target} kkal).`
          );
        } else if (selisih > 300) {
          pengingat.push(
            `Kalori hari ini ${kaloriHariIni} kkal, ${selisih} kkal di atas target bulking (${target} kkal). Jaga surplus tetap wajar.`
          );
        }
      } else if (profile.goal === "CUTTING") {
        if (selisih > 0) {
          pengingat.push(
            `Kalori hari ini ${kaloriHariIni} kkal, melebihi target cutting (${target} kkal) sebanyak ${selisih} kkal.`
          );
        } else if (selisih < -400) {
          pengingat.push(
            `Kalori hari ini jauh di bawah target cutting (${target} kkal). Risiko kehilangan otot, tambah protein/makan.`
          );
        }
      } else if (Math.abs(selisih) > 200) {
        pengingat.push(
          selisih > 0
            ? `Kalori hari ini ${kaloriHariIni} kkal, ${selisih} kkal di atas target maintenance (${target} kkal).`
            : `Kalori hari ini ${kaloriHariIni} kkal, kurang ${-selisih} kkal dari target maintenance (${target} kkal).`
        );
      }
    }

    return NextResponse.json({
      today,
      period: {
        mode,
        start,
        end,
        dataEnd,
        label:
          mode === "month"
            ? labelBulan(bulanDipilih)
            : mode === "30"
              ? "30 hari terakhir"
              : "7 hari terakhir",
      },
      bulanTersedia,
      ringkasan: {
        hariBerlaku,
        hariTerisi,
        totalKalori,
        totalProtein,
        rataKaloriPerHariTercatat,
        rataProteinPerHariTercatat,
        rataOlahragaPerHariTercatat,
        totalTidurMenit,
        rataKalori,
        totalOlahragaMenit,
        hariOlahraga,
        totalSesiOlahraga,
        rataTidurPeriode,
        tanggalKosong,
      },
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
      weighIns: weighInPeriode,
      bbTerbaru,
      tidurTerakhir: tidurTerakhir
        ? {
            mulai: tidurTerakhir.mulai,
            bangun: tidurTerakhir.bangun,
            durasiMenit: tidurTerakhir.durasiMenit,
            tipe: tidurTerakhir.tipe,
          }
        : null,
      rataTidurMenit: rataTidurPeriode,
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
