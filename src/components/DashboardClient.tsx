"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Dumbbell,
  Flame,
  Loader2,
  Moon,
  Scale,
  Target,
} from "lucide-react";
import { LoadingState } from "./LoadingState";
import { MacroChart } from "./dashboard/MacroChart";
import { ActivityChart } from "./dashboard/ActivityChart";
import {
  addDays,
  formatTanggalIndo,
  GOAL_LABEL,
  type GoalType,
} from "@/lib/calc";

interface DailyPoint {
  tanggal: string;
  kalori: number;
  protein: number;
  karbo: number;
  lemak: number;
  isGym: boolean;
  jumlahAsupan: number;
  bbKg: number | null;
  tidurMenit: number;
  olahragaMenit: number;
  sesiOlahraga: number;
  kaloriTerbakar: number;
  aktivitas: { nama: string; durasiMenit: number; kaloriTerbakar: number }[];
  jumlahOlahraga: number;
  tidurMalamMenit: number;
  tidurSiangMenit: number;
  jumlahTidur: number;
}

interface WeekPoint {
  senin: string;
  hariTerisi: number;
  rataKalori: number;
  rataProtein: number;
  sesiOlahraga: number;
  bbTerakhir: number | null;
  jumlahTimbangan: number;
  rataTidurMenit: number;
  totalOlahragaMenit: number;
  kaloriTerbakar: number;
}

interface Ringkasan {
  hariBerlaku: number;
  hariTerisi: number;
  totalKalori: number;
  totalProtein: number;
  rataKaloriPerHariTercatat: number;
  rataProteinPerHariTercatat: number;
  rataOlahragaPerHariTercatat: number;
  totalTidurMenit: number;
  rataKalori: number;
  totalOlahragaMenit: number;
  totalSesiOlahraga: number;
  totalKaloriTerbakar: number;
  rataKaloriTerbakarPerHariTercatat: number;
  hariOlahraga: number;
  rataTidurPeriode: number;
  tanggalKosong: string[];
}

interface DashboardData {
  today: string;
  period: {
    mode: "7" | "30" | "month";
    start: string;
    end: string;
    dataEnd: string;
    label: string;
  };
  bulanTersedia: string[];
  ringkasan: Ringkasan;
  profile: {
    goal: string;
    targetKalori: number;
    targetProteinG: number;
    targetKarboG: number;
    targetLemakG: number;
    bbAwalKg: number;
    targetOlahragaMinggu?: number;
    targetOlahragaSesi?: number;
    proteinMinG?: number;
    proteinMaxG?: number;
    karboMinG?: number;
    karboMaxG?: number;
    lemakMinG?: number;
    lemakMaxG?: number;
  };
  daily: DailyPoint[];
  weekly: WeekPoint[];
  weighIns: { tanggal: string; bbKg: number }[];
  bbTerbaru: { tanggal: string; bbKg: number } | null;
  tidurTerakhir: {
    mulai: string;
    bangun: string;
    durasiMenit: number;
    tipe: string;
  } | null;
  rataTidurMenit: number;
  pengingat: string[];
}

export function DashboardClient({ name }: { name: string }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [mode, setMode] = useState<"7" | "30" | "month">("7");
  const [bulan, setBulan] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ mode });
    if (mode === "month" && bulan) params.set("month", bulan);
    fetch(`/api/dashboard?${params.toString()}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.error) throw new Error(json.error);
        if (!active) return;
        setError("");
        setData(json);
        if (!bulan && json.period?.mode === "month") setBulan(json.period.start.slice(0, 7));
      })
      .catch((err) => {
        if (active)
          setError(err instanceof Error ? err.message : "Gagal memuat dashboard");
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      });
    return () => {
      active = false;
    };
  }, [mode, bulan]);

  function pilihMode(next: "7" | "30") {
    if (next === mode) return;
    setRefreshing(true);
    setMode(next);
  }

  function pilihBulan(next: string) {
    if (!next) return;
    if (next === bulan && mode === "month") return;
    setRefreshing(true);
    setBulan(next);
    setMode("month");
  }

  if (loading) {
    return <LoadingState />;
  }
  if (error || !data) {
    return (
      <div className="p-4 rounded-none bg-red-50 border border-red-200 text-red-700">
        {error || "Gagal memuat dashboard"}
      </div>
    );
  }

  const today = data.daily.find((d) => d.tanggal === data.today) ?? null;
  const lastWeek = data.weekly[0];
  const prevWeek = data.weekly[1];
  const deltaBb =
    lastWeek?.bbTerakhir !== null &&
    lastWeek?.bbTerakhir !== undefined &&
    prevWeek?.bbTerakhir !== null &&
    prevWeek?.bbTerakhir !== undefined
      ? Math.round((lastWeek.bbTerakhir - prevWeek.bbTerakhir) * 10) / 10
      : null;

  const bbChart = data.weighIns.map((w) => ({
    ...w,
    label: formatTanggalIndo(w.tanggal),
  }));
  const bbValues = data.weighIns.map((w) => w.bbKg);
  const bbDomain: [number, number] = bbValues.length
    ? [Math.floor(Math.min(...bbValues) - 1), Math.ceil(Math.max(...bbValues) + 1)]
    : [0, 1];

  // Rangkaian tanggal penuh (termasuk hari tanpa log) agar filter 7/30 hari
  // benar-benar mengubah tampilan.
  const byDate = new Map(data.daily.map((d) => [d.tanggal, d]));
  const hariKosong: DailyPoint = {
    tanggal: "",
    kalori: 0,
    protein: 0,
    karbo: 0,
    lemak: 0,
    isGym: false,
    jumlahAsupan: 0,
    bbKg: null,
    tidurMenit: 0,
    olahragaMenit: 0,
    sesiOlahraga: 0,
    kaloriTerbakar: 0,
    aktivitas: [],
    jumlahOlahraga: 0,
    tidurMalamMenit: 0,
    tidurSiangMenit: 0,
    jumlahTidur: 0,
  };
  const jumlahHari =
    Math.max(0, Math.round(
      (new Date(`${data.period.dataEnd}T00:00:00`).getTime() -
        new Date(`${data.period.start}T00:00:00`).getTime()) /
        86400000
    )) + 1;
  const visibleChart = Array.from({ length: jumlahHari }, (_, i) => {
    const tanggal = addDays(data.period.start, i);
    const d = byDate.get(tanggal) ?? { ...hariKosong, tanggal };
    return {
      ...d,
      label: formatTanggalIndo(tanggal),
    };
  });
  const calorieChart = visibleChart.map((d) => ({
    label: d.label,
    kalori: d.kalori,
    target: data.profile.targetKalori,
  }));

  const goalLabel =
    GOAL_LABEL[data.profile.goal as GoalType] ?? data.profile.goal;
  const progress = (value: number, target: number) =>
    Math.min(100, Math.round((value / target) * 100));
  const durasi = (menit: number) =>
    menit > 0
      ? menit >= 60
        ? `${Math.floor(menit / 60)}j ${menit % 60}m`
        : `${menit}m`
      : "0 mnt";
  const jamTidur = (menit: number) =>
    menit > 0 ? `${Math.floor(menit / 60)}j ${menit % 60}m` : "—";
  const tidurChart = visibleChart.map((d) => ({
    label: d.label,
    malam: Math.round((d.tidurMalamMenit / 60) * 10) / 10,
    siang: Math.round((d.tidurSiangMenit / 60) * 10) / 10,
  }));
  const labelTipeTidur = (tipe: string) =>
    tipe === "SIANG" ? "Tidur siang" : "Tidur malam";

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight text-slate-900 flex items-center gap-2">
            Dashboard
            {loading && data && <Loader2 className="w-4 h-4 animate-spin text-slate-400" />}
          </h1>
          <p className="text-slate-600 text-sm mt-1">
            Halo, <span className="font-semibold text-slate-900">{name}</span>.
            Ringkasan progres {" "}
            <span className="font-semibold text-emerald-700">{goalLabel}</span>
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 w-full lg:flex lg:items-center lg:w-auto">
          <div className="col-span-2 grid grid-cols-2 lg:inline-flex lg:w-auto rounded-none border border-slate-300 overflow-hidden bg-white">
            {(["7", "30"] as const).map((r) => (
              <button
                key={r}
                onClick={() => pilihMode(r)}
                disabled={refreshing}
                aria-pressed={mode === r}
                className={`flex-1 lg:flex-none px-3.5 py-2 text-sm font-medium transition-colors ${
                  mode === r
                    ? "bg-emerald-600 text-white"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {r} hari
              </button>
            ))}
          </div>
          <select
            aria-label="Pilih bulan monitoring"
            value={mode === "month" ? bulan || data.period.start.slice(0, 7) : ""}
            disabled={refreshing}
            onChange={(e) => pilihBulan(e.target.value)}
            className={`col-span-1 w-full lg:w-auto px-3 py-2 border text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
              mode === "month"
                ? "border-emerald-600 text-emerald-700"
                : "border-slate-300 text-slate-600"
            }`}
          >
            <option value="" disabled>
              Pilih bulan…
            </option>
            {data.bulanTersedia.map((b) => (
              <option key={b} value={b}>
                {new Date(`${b}-01T00:00:00`).toLocaleDateString("id-ID", {
                  month: "long",
                  year: "numeric",
                })}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="p-3 border border-red-200 bg-red-50 text-red-700 text-sm">
          {error}
        </div>
      )}

      {refreshing ? (
        <LoadingState />
      ) : (
        <>
      {data.pengingat.length > 0 && (
        <div className="rounded-none border-2 border-emerald-200 bg-emerald-50 p-4">
          <div className="flex items-start gap-2 mb-2">
            <AlertCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <p className="font-semibold text-sm text-emerald-800">
              Pengingat Hari Ini
            </p>
          </div>
          <ul className="space-y-1 ml-7 list-disc text-sm text-emerald-800">
            {data.pengingat.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-4">
          <div className="flex items-center gap-2 text-slate-500 text-xs mb-2">
            <Scale className="w-4 h-4" /> BB Terbaru
          </div>
          <p className="text-2xl font-black tracking-tight text-slate-900">
            {data.bbTerbaru ? `${data.bbTerbaru.bbKg} kg` : "—"}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {data.bbTerbaru
              ? formatTanggalIndo(data.bbTerbaru.tanggal)
              : "Belum ada timbangan"}
          </p>
        </div>
        <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-4">
          <div className="flex items-center gap-2 text-slate-500 text-xs mb-2">
            <Flame className="w-4 h-4" /> Kalori Hari Ini
          </div>
          <p className="text-2xl font-bold text-emerald-700">
            {today?.kalori ?? 0}
            <span className="text-sm font-normal text-slate-500">
              {" "}
              / {data.profile.targetKalori} kkal
            </span>
          </p>
          <div className="mt-2 h-1.5 rounded-none bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-none"
              style={{
                width: `${progress(today?.kalori ?? 0, data.profile.targetKalori)}%`,
              }}
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            Net {(today?.kalori ?? 0) - (today?.kaloriTerbakar ?? 0)} kkal ·
            terbakar {today?.kaloriTerbakar ?? 0} kkal
          </p>
        </div>
        <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-4">
          <div className="flex items-center gap-2 text-slate-500 text-xs mb-2">
            <Dumbbell className="w-4 h-4" /> Olahraga Hari Ini
          </div>
          <p className="text-2xl font-black tracking-tight text-slate-900">
            {durasi(today?.olahragaMenit ?? 0)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {today && today.sesiOlahraga > 0
              ? `${today.sesiOlahraga} sesi · ${formatTanggalIndo(data.today)}`
              : "Belum ada olahraga hari ini"}
          </p>
        </div>
        <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-4">
          <div className="flex items-center gap-2 text-slate-500 text-xs mb-2">
            <Flame className="w-4 h-4" /> Kalori Terbakar Hari Ini
          </div>
          <p className="text-2xl font-bold text-emerald-700 tabular-nums">
            {today?.kaloriTerbakar ?? 0}
            <span className="text-sm font-normal text-slate-500"> kkal</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            estimasi dari {today?.sesiOlahraga ?? 0} sesi olahraga hari ini
          </p>
        </div>
        <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-4 col-span-2 lg:col-span-1">
          <div className="flex items-center gap-2 text-slate-500 text-xs mb-2">
            <Moon className="w-4 h-4" /> Tidur Hari Ini
          </div>
          <p className="text-2xl font-black tracking-tight text-slate-900">
            {jamTidur(today?.tidurMenit ?? 0)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {today && today.jumlahTidur > 0
              ? `${today.jumlahTidur} catatan · ${formatTanggalIndo(data.today)}`
              : "Belum ada catatan tidur"}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-900 flex items-center gap-2">
            <Target className="w-4 h-4 text-emerald-600" />
            Ringkasan {data.period.label}
          </h2>
          <span className="text-[11px] uppercase tracking-[0.12em] text-slate-500">
            {data.ringkasan.hariTerisi}/{data.ringkasan.hariBerlaku} hari terisi
          </span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { l: "Total kalori", v: `${data.ringkasan.totalKalori} kkal` },
            { l: "Total protein", v: `${data.ringkasan.totalProtein} g` },
            {
              l: "Rata-rata kalori",
              v: `${data.ringkasan.rataKaloriPerHariTercatat} kkal`,
            },
            {
              l: "Rata-rata protein",
              v: `${data.ringkasan.rataProteinPerHariTercatat} g`,
            },
            {
              l: "Total olahraga",
              v: `${data.ringkasan.totalOlahragaMenit} mnt`,
            },
            {
              l: "Rata-rata olahraga",
              v: `${data.ringkasan.rataOlahragaPerHariTercatat} mnt`,
            },
            { l: "Hari olahraga", v: `${data.ringkasan.hariOlahraga} hari` },
            {
              l: "Sesi olahraga",
              v: `${data.ringkasan.totalSesiOlahraga} sesi`,
            },
            {
              l: "Total kalori terbakar",
              v: `${data.ringkasan.totalKaloriTerbakar} kkal`,
            },
            {
              l: "Rata-rata terbakar",
              v: `${data.ringkasan.rataKaloriTerbakarPerHariTercatat} kkal`,
            },
            {
              l: "Total tidur",
              v: jamTidur(data.ringkasan.totalTidurMenit),
            },
            {
              l: "Rata-rata tidur",
              v: jamTidur(data.ringkasan.rataTidurPeriode),
            },
          ].map((x) => (
            <div key={x.l} className="p-2.5 border border-slate-200 bg-slate-50">
              <p className="text-[10px] uppercase tracking-[0.12em] text-slate-500">
                {x.l}
              </p>
              <p className="text-sm font-bold text-slate-900 tabular-nums">{x.v}</p>
            </div>
          ))}
        </div>
        {data.ringkasan.tanggalKosong.length > 0 ? (
          <div className="mt-3 p-3 border border-red-200 bg-red-50 text-xs text-red-700">
            <p className="font-semibold mb-1">
              Belum ada log pada {data.ringkasan.tanggalKosong.length} tanggal:
            </p>
            <p>
              {data.ringkasan.tanggalKosong
                .slice(0, 20)
                .map((t) => Number(t.slice(8, 10)))
                .join(", ")}
              {data.ringkasan.tanggalKosong.length > 20 &&
                ` (+${data.ringkasan.tanggalKosong.length - 20} lainnya)`}
            </p>
          </div>
        ) : (
          <p className="mt-3 text-xs text-emerald-700">
            Semua tanggal pada periode ini sudah memiliki log.
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4">
        <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-900 flex items-center gap-2">
                <Scale className="w-4 h-4 text-emerald-600" />
                Grafik Berat Badan
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Data dari catatan timbang berat badan
              </p>
            </div>
            {deltaBb !== null && (
              <span
                className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-none ${
                  deltaBb > 0
                    ? "bg-emerald-50 text-emerald-700"
                    : deltaBb < 0
                      ? "bg-slate-100 text-slate-600"
                      : "bg-slate-100 text-slate-600"
                }`}
              >
                {deltaBb > 0 ? (
                  <ArrowUpRight className="w-3.5 h-3.5" />
                ) : deltaBb < 0 ? (
                  <ArrowDownRight className="w-3.5 h-3.5" />
                ) : null}
                {deltaBb > 0 ? "+" : ""}
                {deltaBb} kg / minggu
              </span>
            )}
          </div>
          {data.weighIns.length === 0 ? (
            <p className="py-16 text-center text-sm text-slate-500">
              Belum ada data berat badan.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={bbChart} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-slate-200)" />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "var(--color-slate-500)", fontSize: 11 }}
                    tickFormatter={(v: string) => v.split(" ").slice(0, 2).join(" ")}
                  />
                  <YAxis
                    domain={bbDomain}
                    width={38}
                    tick={{ fill: "var(--color-slate-500)", fontSize: 11 }}
                    unit=" kg"
                  />
                  <Tooltip
                    formatter={(value) => [`${value} kg`, "Berat Badan"]}
                    contentStyle={{ fontSize: 12, background: "var(--color-slate-100)", color: "var(--color-slate-900)", border: "1px solid var(--color-slate-300)" }}
                    itemStyle={{ color: "var(--color-slate-900)" }}
                    labelStyle={{ color: "var(--color-slate-500)" }}
                  />
                  <defs>
                    <linearGradient id="bbFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ef4444" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#ef4444" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <Area
                    type="monotone"
                    dataKey="bbKg"
                    stroke="#dc2626"
                    strokeWidth={2}
                    fill="url(#bbFill)"
                    dot={{ r: 3, fill: "#dc2626" }}
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-900 flex items-center gap-2">
              <Flame className="w-4 h-4 text-emerald-600" />
              Grafik Kalori Harian
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              Target {data.profile.targetKalori} kkal
            </span>
          </div>
          {visibleChart.every((d) => d.kalori === 0) ? (
            <p className="py-16 text-center text-sm text-slate-500">
              Belum ada kalori tercatat pada rentang ini.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={calorieChart} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="kaloriFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ef4444" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#ef4444" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-slate-200)" />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "var(--color-slate-500)", fontSize: 11 }}
                    tickFormatter={(v: string) => v.split(" ").slice(0, 2).join(" ")}
                  />
                  <YAxis width={38} tick={{ fill: "var(--color-slate-500)", fontSize: 11 }} />
                  <Tooltip
                    formatter={(value, name) => [
                      `${value} kkal`,
                      name === "kalori" ? "Kalori" : "Target",
                    ]}
                    contentStyle={{ fontSize: 12, background: "var(--color-slate-100)", color: "var(--color-slate-900)", border: "1px solid var(--color-slate-300)" }}
                    itemStyle={{ color: "var(--color-slate-900)" }}
                    labelStyle={{ color: "var(--color-slate-500)" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="kalori"
                    stroke="#dc2626"
                    strokeWidth={2}
                    fill="url(#kaloriFill)"
                  />
                  <Line
                    type="monotone"
                    dataKey="target"
                    stroke="var(--color-slate-500)"
                    strokeDasharray="5 5"
                    strokeWidth={1.5}
                    dot={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <MacroChart
          title="Protein"
          dataKey="protein"
          color="#dc2626"
          target={data.profile.targetProteinG}
          targetMin={data.profile.proteinMinG}
          targetMax={data.profile.proteinMaxG}
          data={visibleChart}
        />
        <MacroChart
          title="Karbo"
          dataKey="karbo"
          color="#f87171"
          target={data.profile.targetKarboG}
          targetMin={data.profile.karboMinG}
          targetMax={data.profile.karboMaxG}
          data={visibleChart}
        />
        <MacroChart
          title="Lemak"
          dataKey="lemak"
          color="#94a3b8"
          target={data.profile.targetLemakG}
          targetMin={data.profile.lemakMinG}
          targetMax={data.profile.lemakMaxG}
          data={visibleChart}
        />
      </div>

      <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-4 sm:p-5">
        <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-900 flex items-center gap-2 mb-1">
          <Target className="w-4 h-4 text-emerald-600" />
          Ringkasan Makro Hari Ini
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Dibandingkan target harian Anda
        </p>
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            {
              label: "Protein",
              value: today?.protein ?? 0,
              target: data.profile.targetProteinG,
              color: "bg-emerald-600",
            },
            {
              label: "Karbo",
              value: today?.karbo ?? 0,
              target: data.profile.targetKarboG,
              color: "bg-emerald-400",
            },
            {
              label: "Lemak",
              value: today?.lemak ?? 0,
              target: data.profile.targetLemakG,
              color: "bg-slate-400",
            },
          ].map((m) => (
            <div key={m.label}>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="font-medium text-slate-700">{m.label}</span>
                <span className="text-slate-500">
                  {m.value}g / {m.target}g
                </span>
              </div>
              <div className="h-2 rounded-none bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-none ${m.color}`}
                  style={{ width: `${progress(m.value, m.target)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-900 flex items-center gap-2">
              <Moon className="w-4 h-4 text-emerald-600" />
              Monitoring Tidur
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tidur dicatat pada tanggal bangun (termasuk tidur siang)
            </p>
          </div>
          <div className="flex gap-2">
            <div className="px-3 py-2 border border-slate-200 bg-slate-50">
              <p className="text-[11px] text-slate-500">
                {data.tidurTerakhir
                  ? labelTipeTidur(data.tidurTerakhir.tipe)
                  : "Tidur terakhir"}
              </p>
              <p className="text-sm font-bold text-slate-900">
                {data.tidurTerakhir
                  ? jamTidur(data.tidurTerakhir.durasiMenit)
                  : "—"}
              </p>
            </div>
            <div className="px-3 py-2 border border-slate-200 bg-slate-50">
              <p className="text-[11px] text-slate-500">Rata-rata / hari</p>
              <p className="text-sm font-bold text-slate-900">
                {jamTidur(data.rataTidurMenit)}
              </p>
            </div>
          </div>
        </div>
        {tidurChart.every((d) => d.malam === 0 && d.siang === 0) ? (
          <p className="py-10 text-center text-sm text-slate-500">
            Belum ada catatan tidur pada rentang ini.
          </p>
        ) : (
          <>
            <div className="flex items-center gap-4 mb-2 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 bg-emerald-600 inline-block" /> Tidur malam
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 bg-emerald-400 inline-block" /> Tidur siang
              </span>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={tidurChart} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-slate-200)" />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "var(--color-slate-500)", fontSize: 11 }}
                    tickFormatter={(v: string) => v.split(" ").slice(0, 2).join(" ")}
                  />
                  <YAxis width={38} tick={{ fill: "var(--color-slate-500)", fontSize: 11 }} unit=" j" />
                  <Tooltip
                    formatter={(value, name) => [
                      `${value} jam`,
                      name === "malam" ? "Tidur malam" : "Tidur siang",
                    ]}
                    contentStyle={{ fontSize: 12, background: "var(--color-slate-100)", color: "var(--color-slate-900)", border: "1px solid var(--color-slate-300)" }}
                    itemStyle={{ color: "var(--color-slate-900)" }}
                    labelStyle={{ color: "var(--color-slate-500)" }}
                  />
                  <Bar dataKey="malam" stackId="tidur" fill="#dc2626" radius={0} />
                  <Bar dataKey="siang" stackId="tidur" fill="#fca5a5" radius={0} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </div>

      <ActivityChart
        data={visibleChart}
        targetHarian={Math.max(
          1,
          Math.round((data.profile.targetOlahragaMinggu ?? 180) / 7)
        )}
        targetMingguan={data.profile.targetOlahragaMinggu ?? 180}
      />

      <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-4 sm:p-5">
        <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-900 flex items-center gap-2 mb-4">
          <CalendarDays className="w-4 h-4 text-emerald-600" />
          Progres Mingguan
        </h2>
        {data.weekly.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Belum ada data mingguan.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-200">
                  <th className="py-2 pr-3 font-medium">Minggu</th>
                  <th className="py-2 pr-3 font-medium text-right">Rata Kalori</th>
                  <th className="py-2 pr-3 font-medium text-right">Rata Protein</th>
                  <th className="py-2 pr-3 font-medium text-right">Terisi</th>
                  <th className="py-2 pr-3 font-medium text-right">BB Terakhir</th>
                  <th className="py-2 pr-3 font-medium text-right">Olahraga</th>
                  <th className="py-2 pr-3 font-medium text-right">Terbakar</th>
                  <th className="py-2 pr-3 font-medium text-right">Tidur</th>
                  <th className="py-2 font-medium text-right">Timbangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.weekly.map((w) => (
                  <tr key={w.senin} className="text-slate-700">
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      {formatTanggalIndo(w.senin)} – {formatTanggalIndo(addDays(w.senin, 6))}
                    </td>
                    <td className="py-2.5 pr-3 text-right whitespace-nowrap">{w.rataKalori} kkal</td>
                    <td className="py-2.5 pr-3 text-right whitespace-nowrap">{w.rataProtein} g</td>
                    <td className="py-2.5 pr-3 text-right whitespace-nowrap">{w.hariTerisi}/7</td>
                    <td className="py-2.5 pr-3 text-right whitespace-nowrap">
                      {w.bbTerakhir !== null ? `${w.bbTerakhir} kg` : "—"}
                    </td>
                    <td className="py-2.5 pr-3 text-right whitespace-nowrap">
                      {w.totalOlahragaMenit} mnt · {w.sesiOlahraga} sesi
                    </td>
                    <td className="py-2.5 pr-3 text-right whitespace-nowrap">
                      {w.kaloriTerbakar ?? 0} kkal
                    </td>
                    <td className="py-2.5 pr-3 text-right whitespace-nowrap">{jamTidur(w.rataTidurMenit)}</td>
                    <td className="py-2.5 text-right">{w.jumlahTimbangan}x</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

        </>
      )}
      <div className="text-xs text-slate-400 text-center pb-2">
        Menampilkan {data.period.label} • {data.daily.length} hari berisi data •
        Sehut Tracker
      </div>
    </div>
  );
}
