import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { guardMutation } from "@/lib/api-guard";
import { hitungTargetNutrisi, hitungUmur } from "@/lib/calc";
import { getUserToday } from "@/lib/timezone";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const profile = await prisma.profile.findUnique({
    where: { userId: user.id },
  });
  return NextResponse.json({ profile });
}

export async function PUT(req: Request) {
  const guardError = await guardMutation(req, {
    key: "profile",
    limit: 10,
    windowMs: 60 * 1000,
  });
  if (guardError) return guardError;
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const tinggiCm = Number(body.tinggiCm);

    const existingProfile = await prisma.profile.findUnique({
      where: { userId: user.id },
    });
    // Mode edit boleh tidak mengirim bbAwalKg (BB awal tetap disimpan)
    const bbAwalKg = Number.isFinite(Number(body.bbAwalKg))
      ? Number(body.bbAwalKg)
      : (existingProfile?.bbAwalKg ?? NaN);
    // BB baru dari halaman Profil & Target -> disimpan sebagai timbangan hari ini
    const bbTerbaruInput = Number(body.bbTerbaru);
    const bbTerbaruValid =
      body.bbTerbaru !== undefined &&
      Number.isFinite(bbTerbaruInput) &&
      bbTerbaruInput >= 20 &&
      bbTerbaruInput <= 300;
    const tanggalLahir =
      typeof body.tanggalLahir === "string" && body.tanggalLahir.trim()
        ? body.tanggalLahir.trim()
        : null;
    const umurInput = Number(body.umur);
    // Umur dihitung server-side dari tanggal lahir (tidak dipercaya dari client)
    const umurDariLahir = tanggalLahir ? hitungUmur(tanggalLahir) : null;
    const umur = umurDariLahir ?? umurInput;
    const jenisKelamin = String(body.jenisKelamin || "L");
    const aktivitasLevel = String(body.aktivitasLevel || "MODERATE");
    const goal = String(body.goal || "BULKING");
    const surplusInput = Number(body.targetSurplusKkal);

    if (tanggalLahir && umurDariLahir === null) {
      return NextResponse.json(
        { error: "Tanggal lahir tidak valid" },
        { status: 400 }
      );
    }
    if (umurDariLahir === null && (!Number.isFinite(umur) || umur < 10 || umur > 100)) {
      return NextResponse.json(
        { error: "Tanggal lahir wajib diisi dengan benar" },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(tinggiCm) ||
      tinggiCm < 100 ||
      tinggiCm > 250 ||
      !Number.isFinite(bbAwalKg) ||
      bbAwalKg < 20 ||
      bbAwalKg > 300 ||
      umur < 10 ||
      umur > 100
    ) {
      return NextResponse.json(
        {
          error:
            "Data tubuh tidak valid (TB: 100–250 cm, BB: 20–300 kg)",
        },
        { status: 400 }
      );
    }
    if (!["L", "P"].includes(jenisKelamin)) {
      return NextResponse.json(
        { error: "Jenis kelamin tidak valid" },
        { status: 400 }
      );
    }
    if (
      !["SEDENTARY", "LIGHT", "MODERATE", "ACTIVE", "VERY_ACTIVE"].includes(
        aktivitasLevel
      )
    ) {
      return NextResponse.json(
        { error: "Level aktivitas tidak valid" },
        { status: 400 }
      );
    }
    if (!["BULKING", "CUTTING", "MAINTAIN", "REKOMPOSISI"].includes(goal)) {
      return NextResponse.json({ error: "Tujuan tidak valid" }, { status: 400 });
    }

    // Surplus/defisit diisi manual oleh user; tidak ada default otomatis.
    const targetSurplusKkal = Number.isFinite(surplusInput)
      ? Math.round(surplusInput)
      : 0;

    if (targetSurplusKkal < -1000 || targetSurplusKkal > 1000) {
      return NextResponse.json(
        { error: "Surplus/defisit kalori harus antara -1000 dan 1000" },
        { status: 400 }
      );
    }

    // BB untuk perhitungan mengikuti timbangan terbaru (jika ada)
    const latestWeighIn = await prisma.weighIn.findFirst({
      where: { userId: user.id },
      orderBy: { tanggal: "desc" },
      select: { bbKg: true },
    });
    const bbHitung = bbTerbaruValid
      ? bbTerbaruInput
      : (latestWeighIn?.bbKg ?? bbAwalKg);

    const calculated = hitungTargetNutrisi({
      tinggiCm,
      bbKg: bbHitung,
      umur,
      jenisKelamin: jenisKelamin as "L" | "P",
      aktivitasLevel: aktivitasLevel as
        | "SEDENTARY"
        | "LIGHT"
        | "MODERATE"
        | "ACTIVE"
        | "VERY_ACTIVE",
      goal: goal as "BULKING" | "CUTTING" | "MAINTAIN",
      surplusKkal: targetSurplusKkal,
    });

    // Target bisa dioverride manual oleh user
    const targetKalori = body.targetKalori
      ? Number(body.targetKalori)
      : calculated.targetKalori;
    const targetProteinG = body.targetProteinG
      ? Number(body.targetProteinG)
      : calculated.targetProteinG;
    const targetKarboG = body.targetKarboG
      ? Number(body.targetKarboG)
      : calculated.targetKarboG;
    const targetLemakG = body.targetLemakG
      ? Number(body.targetLemakG)
      : calculated.targetLemakG;

    if (
      targetKalori < 1200 ||
      targetProteinG < 20 ||
      targetKarboG < 20 ||
      targetLemakG < 10
    ) {
      return NextResponse.json(
        {
          error:
            "Target terlalu rendah. Kurangi defisit kalori (target kalori minimal 1200 kkal).",
        },
        { status: 400 }
      );
    }

    const data = {
      tinggiCm,
      bbAwalKg,
      umur,
      tanggalLahir,
      jenisKelamin,
      aktivitasLevel,
      goal,
      targetSurplusKkal,
      targetKalori,
      targetProteinG,
      targetKarboG,
      targetLemakG,
    };

    const profile = await prisma.profile.upsert({
      where: { userId: user.id },
      update: data,
      create: { userId: user.id, ...data },
    });

    if (bbTerbaruValid) {
      // Tanggal menurut waktu user; data pada tanggal itu ditimpa dengan nilai terbaru
      const tanggal = await getUserToday();
      const log = await prisma.dailyLog.upsert({
        where: { userId_tanggal: { userId: user.id, tanggal } },
        update: {},
        create: { userId: user.id, tanggal },
      });
      await prisma.weighIn.upsert({
        where: { userId_tanggal: { userId: user.id, tanggal } },
        update: { bbKg: bbTerbaruInput, dailyLogId: log.id },
        create: {
          userId: user.id,
          tanggal,
          bbKg: bbTerbaruInput,
          dailyLogId: log.id,
        },
      });
    }

    return NextResponse.json({ profile, calculated });
  } catch (err) {
    console.error("Profile error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan profil" },
      { status: 500 }
    );
  }
}
