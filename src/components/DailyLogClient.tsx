"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  Copy,
  Dumbbell,
  Loader2,
  Moon,
  Activity as ActivityIcon,
  Pencil,
  Plus,
  Save,
  Scale,
  Trash2,
} from "lucide-react";
import {
  formatDurasi,
  formatTanggalIndo,
  getTodayString,
  JENIS_MAKAN_LABEL,
  type JenisMakan,
} from "@/lib/calc";
import { AddFoodDialog, type EntryPayload } from "./AddFoodDialog";
import { konfirmasi } from "@/lib/alert";
import { EditFoodDialog } from "./EditFoodDialog";
import { EditSleepDialog } from "./EditSleepDialog";
import { EditActivityDialog } from "./EditActivityDialog";

interface Entry {
  id: string;
  jenisMakan: string;
  namaSnapshot: string;
  jumlah: number;
  satuan: string;
  gramDihitung: number;
  kalori: number;
  protein: number;
  karbo: number;
  lemak: number;
}

interface SleepEntry {
  id: string;
  mulai: string;
  bangun: string;
  durasiMenit: number;
  tipe: string;
}

interface ActivityEntry {
  id: string;
  nama: string;
  durasiMenit: number;
  intensitas: string;
  catatan: string | null;
}

interface LogData {
  id: string;
  tanggal: string;
  isGym: boolean;
  catatanWorkout: string | null;
  catatan: string | null;
  entries: Entry[];
  sleeps: SleepEntry[];
  activities: ActivityEntry[];
  weighIn: { id: string; bbKg: number } | null;
}

const OLAHRAGA = [
  "Lari",
  "Jalan Cepat",
  "Badminton",
  "Voli",
  "Sepak Bola",
  "Futsal",
  "Basket",
  "Renang",
  "Bersepeda",
  "Tenis",
  "Tenis Meja",
  "Yoga",
  "Pilates",
  "HIIT",
  "Senam",
  "Mendaki",
  "Tinju",
  "Muay Thai",
  "Karate",
  "Panahan",
  "Golf",
  "Skateboard",
  "Dansa",
  "Lainnya",
];

const INTENSITAS_LABEL: Record<string, string> = {
  RINGAN: "Ringan",
  SEDANG: "Sedang",
  BERAT: "Berat",
};

export function DailyLogClient({
  initialTanggal,
  initialLog,
  targetKalori,
  targetProteinG,
}: {
  initialTanggal: string;
  initialLog: LogData | null;
  targetKalori: number;
  targetProteinG: number;
}) {
  const [tanggal, setTanggal] = useState(initialTanggal);
  const [log, setLog] = useState<LogData | null>(initialLog);
  const [isGym, setIsGym] = useState(initialLog?.isGym ?? false);
  const [catatanWorkout, setCatatanWorkout] = useState(
    initialLog?.catatanWorkout ?? ""
  );
  const [catatan, setCatatan] = useState(initialLog?.catatan ?? "");
  const [bbInput, setBbInput] = useState(
    initialLog?.weighIn ? String(initialLog.weighIn.bbKg) : ""
  );
  const [showPicker, setShowPicker] = useState(false);
  const [editingEntry, setEditingEntry] = useState<Entry | null>(null);
  const [editingSleep, setEditingSleep] = useState<SleepEntry | null>(null);
  const [editingActivity, setEditingActivity] = useState<ActivityEntry | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [savingLog, setSavingLog] = useState(false);
  const [savingBb, setSavingBb] = useState(false);
  const [sleepMulai, setSleepMulai] = useState("");
  const [sleepBangun, setSleepBangun] = useState("");
  const [sleepTipe, setSleepTipe] = useState<"MALAM" | "SIANG">("MALAM");
  const [savingSleep, setSavingSleep] = useState(false);
  const [sleepError, setSleepError] = useState("");
  const [actNama, setActNama] = useState("Lari");
  const [actNamaLain, setActNamaLain] = useState("");
  const [actDurasi, setActDurasi] = useState("");
  const [actIntensitas, setActIntensitas] = useState<"RINGAN" | "SEDANG" | "BERAT">(
    "SEDANG"
  );
  const [actCatatan, setActCatatan] = useState("");
  const [savingAct, setSavingAct] = useState(false);
  const [actError, setActError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`/api/logs?tanggal=${tanggal}`)
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        const l = data.log as LogData | null;
        setLog(l);
        setIsGym(l?.isGym ?? false);
        setCatatanWorkout(l?.catatanWorkout ?? "");
        setCatatan(l?.catatan ?? "");
        setBbInput(l?.weighIn ? String(l.weighIn.bbKg) : "");
      })
      .catch(() => {
        if (active) setError("Gagal memuat log harian");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tanggal]);

  const entries = useMemo(() => log?.entries ?? [], [log]);
  const sleeps = useMemo(() => log?.sleeps ?? [], [log]);
  const activities = useMemo(() => log?.activities ?? [], [log]);
  const totalOlahraga = useMemo(
    () => activities.reduce((acc, a) => acc + a.durasiMenit, 0),
    [activities]
  );
  const totalTidur = useMemo(
    () => sleeps.reduce((acc, s) => acc + s.durasiMenit, 0),
    [sleeps]
  );
  const totals = useMemo(
    () =>
      entries.reduce(
        (acc, e) => ({
          kalori: acc.kalori + e.kalori,
          protein: acc.protein + e.protein,
          karbo: acc.karbo + e.karbo,
          lemak: acc.lemak + e.lemak,
        }),
        { kalori: 0, protein: 0, karbo: 0, lemak: 0 }
      ),
    [entries]
  );

  async function saveLog(
    overrides?: Partial<{ gym: boolean; workout: string; note: string }>
  ): Promise<boolean> {
    setSavingLog(true);
    setError("");
    try {
      const res = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tanggal,
          isGym: overrides?.gym ?? isGym,
          catatanWorkout: overrides?.workout ?? catatanWorkout,
          catatan: overrides?.note ?? catatan,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan log");
      const l = data.log as LogData;
      setLog((prev) => ({
        ...(prev ?? {
          id: l.id,
          tanggal,
          entries: [],
          sleeps: [],
          activities: [],
          weighIn: null,
          catatanWorkout: null,
          catatan: null,
          isGym: false,
        }),
        id: l.id,
        tanggal,
        isGym: l.isGym,
        catatanWorkout: l.catatanWorkout,
        catatan: l.catatan,
        weighIn: l.weighIn,
      }));
      setIsGym(l.isGym);
      setNotice("Log tersimpan");
      setTimeout(() => setNotice(""), 2000);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan log");
      return false;
    } finally {
      setSavingLog(false);
    }
  }

  async function handleToggleGym(next: boolean) {
    const sebelumnya = isGym;
    setIsGym(next);
    const ok = await saveLog({ gym: next });
    if (!ok) setIsGym(sebelumnya);
  }

  async function handleAddSleep() {
    setSleepError("");
    if (!sleepMulai || !sleepBangun) {
      setSleepError("Isi jam tidur dan jam bangun");
      return;
    }
    setSavingSleep(true);
    try {
      const res = await fetch("/api/sleep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mulai: sleepMulai,
          bangun: sleepBangun,
          tipe: sleepTipe,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan tidur");
      if (data.tanggal === tanggal) {
        setLog((prev) =>
          prev
            ? {
                ...prev,
                sleeps: [...(prev.sleeps ?? []), data.sleep].sort((a, b) =>
                  a.mulai.localeCompare(b.mulai)
                ),
              }
            : prev
        );
        setNotice("Jadwal tidur tersimpan");
        setTimeout(() => setNotice(""), 2500);
        setSleepMulai("");
        setSleepBangun("");
      } else {
        // Tidur tercatat pada tanggal bangun yang berbeda: pindah ke tanggal itu
        setNotice(
          `Tidur dicatat pada tanggal bangun: ${formatTanggalIndo(data.tanggal)}`
        );
        setSleepMulai("");
        setSleepBangun("");
        setTanggal(data.tanggal);
      }
    } catch (err) {
      setSleepError(err instanceof Error ? err.message : "Gagal menyimpan tidur");
    } finally {
      setSavingSleep(false);
    }
  }

  async function handleAddActivity() {
    setActError("");
    const nama = actNama === "Lainnya" ? actNamaLain.trim() : actNama;
    const durasi = Number(actDurasi);
    if (!nama) {
      setActError("Isi nama olahraga");
      return;
    }
    if (!Number.isFinite(durasi) || durasi < 1 || durasi > 600) {
      setActError("Durasi harus 1–600 menit");
      return;
    }
    setSavingAct(true);
    try {
      const res = await fetch("/api/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tanggal,
          nama,
          durasiMenit: durasi,
          intensitas: actIntensitas,
          catatan: actCatatan,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan olahraga");
      setLog((prev) =>
        prev
          ? { ...prev, activities: [...(prev.activities ?? []), data.activity] }
          : prev
      );
      setActDurasi("");
      setActCatatan("");
      if (actNama === "Lainnya") setActNamaLain("");
      setNotice("Olahraga tersimpan");
      setTimeout(() => setNotice(""), 2500);
    } catch (err) {
      setActError(err instanceof Error ? err.message : "Gagal menyimpan olahraga");
    } finally {
      setSavingAct(false);
    }
  }

  async function handleDeleteActivity(id: string) {
    if (!(await konfirmasi("Catatan olahraga ini akan dihapus.", "Hapus olahraga?"))) return;
    const res = await fetch(`/api/activities/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setActError(data.error || "Gagal menghapus olahraga");
      return;
    }
    setLog((prev) =>
      prev
        ? { ...prev, activities: prev.activities.filter((a) => a.id !== id) }
        : prev
    );
  }

  async function handleSaveEntryEdit(data: {
    namaSnapshot: string;
    jenisMakan: JenisMakan;
    kalori: number;
    protein: number;
    karbo: number;
    lemak: number;
  }) {
    if (!editingEntry) return;
    const res = await fetch(`/api/logs/entries/${editingEntry.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Gagal menyimpan");
    setLog((prev) =>
      prev
        ? {
            ...prev,
            entries: prev.entries.map((e) =>
              e.id === editingEntry.id ? { ...e, ...json.entry } : e
            ),
          }
        : prev
    );
    setEditingEntry(null);
  }

  async function handleSaveSleepEdit(data: {
    mulai: string;
    bangun: string;
    tipe: "MALAM" | "SIANG";
  }) {
    if (!editingSleep) return;
    const res = await fetch(`/api/sleep/${editingSleep.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Gagal menyimpan");
    if (json.tanggal === tanggal) {
      setLog((prev) =>
        prev
          ? {
              ...prev,
              sleeps: prev.sleeps
                .map((s) => (s.id === editingSleep.id ? json.sleep : s))
                .sort((a, b) => a.mulai.localeCompare(b.mulai)),
            }
          : prev
      );
      setEditingSleep(null);
    } else {
      setEditingSleep(null);
      setNotice(
        `Tidur dipindah ke tanggal bangun: ${formatTanggalIndo(json.tanggal)}`
      );
      setTanggal(json.tanggal);
    }
  }

  async function handleSaveActivityEdit(data: {
    nama: string;
    durasiMenit: number;
    intensitas: string;
    catatan: string;
  }) {
    if (!editingActivity) return;
    const res = await fetch(`/api/activities/${editingActivity.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Gagal menyimpan");
    setLog((prev) =>
      prev
        ? {
            ...prev,
            activities: prev.activities.map((a) =>
              a.id === editingActivity.id ? json.activity : a
            ),
          }
        : prev
    );
    setEditingActivity(null);
  }

  async function handleDeleteSleep(id: string) {
    if (!(await konfirmasi("Catatan tidur ini akan dihapus.", "Hapus tidur?"))) return;
    const res = await fetch(`/api/sleep/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal menghapus tidur");
      return;
    }
    setLog((prev) =>
      prev ? { ...prev, sleeps: prev.sleeps.filter((s) => s.id !== id) } : prev
    );
  }

  async function handleAddFood(payload: EntryPayload) {
    setError("");
    const res = await fetch("/api/logs/entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, tanggal }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Gagal menambah makanan");
    setLog((prev) =>
      prev
        ? { ...prev, entries: [...prev.entries, data.entry] }
        : {
            id: "",
            tanggal,
            isGym,
            catatanWorkout: catatanWorkout || null,
            catatan: catatan || null,
            entries: [data.entry],
            sleeps: [],
            activities: [],
            weighIn: null,
          }
    );
    setShowPicker(false);
  }

  async function handleDeleteEntry(id: string) {
    if (!(await konfirmasi("Entri makanan ini akan dihapus.", "Hapus makanan?"))) return;
    const res = await fetch(`/api/logs/entries/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal menghapus entri");
      return;
    }
    setLog((prev) =>
      prev ? { ...prev, entries: prev.entries.filter((e) => e.id !== id) } : prev
    );
  }

  async function handleSaveBb() {
    const bb = Number(bbInput);
    if (!Number.isFinite(bb) || bb < 20 || bb > 300) {
      setError("BB harus antara 20–300 kg");
      return;
    }
    setSavingBb(true);
    setError("");
    try {
      const res = await fetch("/api/weigh-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tanggal, bbKg: bb }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan BB");
      if (log) {
        setLog({ ...log, weighIn: data.weighIn });
      } else {
        const refreshed = await fetch(`/api/logs?tanggal=${tanggal}`).then((r) =>
          r.json()
        );
        setLog(refreshed.log);
      }
      setNotice("Berat badan tersimpan");
      setTimeout(() => setNotice(""), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan BB");
    } finally {
      setSavingBb(false);
    }
  }

  async function handleDeleteBb() {
    if (!(await konfirmasi("Catatan berat badan tanggal ini akan dihapus.", "Hapus berat badan?"))) return;
    const res = await fetch(`/api/weigh-in?tanggal=${tanggal}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal menghapus BB");
      return;
    }
    setLog((prev) => (prev ? { ...prev, weighIn: null } : prev));
    setBbInput("");
  }

  async function handleCopyYesterday() {
    setError("");
    setNotice("");
    const res = await fetch("/api/logs/copy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tanggal }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal menyalin log");
      return;
    }
    const refreshed = await fetch(`/api/logs?tanggal=${tanggal}`).then((r) =>
      r.json()
    );
    setLog(refreshed.log);
    setNotice(`${data.copied} makanan disalin dari kemarin`);
    setTimeout(() => setNotice(""), 2500);
  }

  const grouped = useMemo(() => {
    const groups: Record<string, Entry[]> = {};
    for (const e of entries) {
      (groups[e.jenisMakan] ??= []).push(e);
    }
    return groups;
  }, [entries]);

  const inputCls =
    "w-full px-3 py-2 rounded-none border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm bg-white";

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-none border border-slate-200 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Log Harian</h1>
            <p className="text-slate-600 text-sm mt-1">
            Catat makanan yang kamu makan (nama + gram). Kalori dan makro
            dihitung otomatis dengan bantuan AI.
          </p>
          </div>
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-slate-500" />
            <input
              type="date"
              value={tanggal}
              max={getTodayString()}
              style={{ minWidth: 0 }}
              onChange={(e) => {
                setTanggal(e.target.value);
                setLoading(true);
                setError("");
              }}
              className="px-3 py-2 rounded-none border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-none bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}
        {notice && (
          <div className="mt-4 p-3 rounded-none bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2">
            <Check className="w-4 h-4" /> {notice}
          </div>
        )}

        <div className="mt-5 grid sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-none bg-emerald-50 border border-emerald-100">
            <p className="text-xs text-slate-600">Kalori</p>
            <p className="text-lg font-bold text-emerald-700">
              {Math.round(totals.kalori)}
              <span className="text-xs font-normal text-slate-500">
                {" "}
                / {targetKalori}
              </span>
            </p>
          </div>
          <div className="p-3 rounded-none bg-emerald-50 border border-emerald-100">
            <p className="text-xs text-slate-600">Protein</p>
            <p className="text-lg font-bold text-emerald-700">
              {Math.round(totals.protein)}g
              <span className="text-xs font-normal text-slate-500">
                {" "}
                / {targetProteinG}g
              </span>
            </p>
          </div>
          <div className="p-3 rounded-none bg-emerald-50 border border-emerald-100">
            <p className="text-xs text-slate-600">Karbo</p>
            <p className="text-lg font-bold text-emerald-700">
              {Math.round(totals.karbo)}g
            </p>
          </div>
          <div className="p-3 rounded-none bg-slate-100 border border-slate-200">
            <p className="text-xs text-slate-600">Lemak</p>
            <p className="text-lg font-bold text-slate-700">
              {Math.round(totals.lemak)}g
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-none border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="font-semibold text-slate-900">
            Makanan {formatTanggalIndo(tanggal)}
          </h2>
          <div className="flex gap-2">
            <button
              onClick={handleCopyYesterday}
              className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-none border border-slate-300 text-slate-600 hover:bg-slate-50 font-medium"
            >
              <Copy className="w-3.5 h-3.5" /> Salin kemarin
            </button>
            <button
              onClick={() => setShowPicker(true)}
              className="flex items-center gap-1.5 text-sm px-3.5 py-2 rounded-none bg-emerald-600 text-white hover:bg-emerald-700 font-semibold"
            >
              <Plus className="w-4 h-4" /> Tambah Makanan
            </button>
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Memuat...
          </div>
        ) : entries.length === 0 ? (
          <div className="py-10 text-center text-slate-500">
            Belum ada makanan tercatat untuk tanggal ini.
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {(Object.keys(JENIS_MAKAN_LABEL) as JenisMakan[]).map((key) => {
              const items = grouped[key];
              if (!items || items.length === 0) return null;
              return (
                <div key={key}>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                    {JENIS_MAKAN_LABEL[key]}
                  </h3>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-none overflow-hidden">
                    {items.map((e) => (
                      <div
                        key={e.id}
                        className="px-3.5 py-3 grid grid-cols-[1fr_auto_2rem] items-center gap-3 hover:bg-slate-50"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-800 truncate">
                            {e.namaSnapshot}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {e.satuan === "GRAM"
                              ? `${e.gramDihitung} g`
                              : `${e.jumlah} porsi`}
                          </p>
                        </div>
                        <div className="text-right tabular-nums">
                          <p className="text-sm font-semibold text-slate-800 whitespace-nowrap">
                            {Math.round(e.kalori)} kkal
                          </p>
                          <p className="text-[11px] text-slate-500 whitespace-nowrap">
                            P {Math.round(e.protein)}g • K {Math.round(e.karbo)}g • L{" "}
                            {Math.round(e.lemak)}g
                          </p>
                        </div>
                        <div className="flex items-center justify-self-end">
                          <button
                            onClick={() => setEditingEntry(e)}
                            className="w-8 h-8 flex items-center justify-center text-slate-400 hover:bg-emerald-50 hover:text-emerald-600"
                            aria-label="Ubah entri"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteEntry(e.id)}
                            className="w-8 h-8 flex items-center justify-center text-slate-400 hover:bg-red-50 hover:text-red-600"
                            aria-label="Hapus entri"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="bg-white rounded-none border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-none flex items-center justify-center bg-emerald-600 text-white">
              <Moon className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-semibold text-slate-900">Jadwal Tidur</h2>
              <p className="text-xs text-slate-500">
                Dicatat pada tanggal bangun • Total {formatDurasi(totalTidur)}
              </p>
            </div>
          </div>
        </div>

        {sleeps.length > 0 && (
          <div className="divide-y divide-slate-100 border border-slate-200">
            {sleeps.map((s) => (
              <div
                key={s.id}
                className="px-3.5 py-3 grid grid-cols-[1fr_auto_2rem] items-center gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-[0.12em] px-1.5 py-0.5 border ${
                        s.tipe === "SIANG"
                          ? "border-slate-300 text-slate-500"
                          : "border-emerald-600 bg-emerald-600 text-white"
                      }`}
                    >
                      {s.tipe === "SIANG" ? "Siang" : "Malam"}
                    </span>
                    <p className="text-sm font-medium text-slate-800">
                      {s.tipe === "SIANG" ? "Tidur Siang" : "Tidur Malam"}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500">
                    {formatTanggalIndo(s.mulai.slice(0, 10))} {s.mulai.slice(11)} →{" "}
                    {formatTanggalIndo(s.bangun.slice(0, 10))} {s.bangun.slice(11)}
                  </p>
                </div>
                <span className="text-xs font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                  {formatDurasi(s.durasiMenit)}
                </span>
                <div className="flex items-center justify-self-end">
                  <button
                    onClick={() => setEditingSleep(s)}
                    className="w-8 h-8 flex items-center justify-center text-slate-400 hover:bg-emerald-50 hover:text-emerald-600"
                    aria-label="Ubah tidur"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteSleep(s.id)}
                    className="w-8 h-8 flex items-center justify-center text-slate-400 hover:bg-red-50 hover:text-red-600"
                    aria-label="Hapus tidur"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Tidur Mulai
            </label>
            <input
              type="datetime-local"
              value={sleepMulai}
              onChange={(e) => setSleepMulai(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Bangun
            </label>
            <input
              type="datetime-local"
              value={sleepBangun}
              onChange={(e) => setSleepBangun(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Jenis
            </label>
            <select
              value={sleepTipe}
              onChange={(e) =>
                setSleepTipe(e.target.value as "MALAM" | "SIANG")
              }
              className={inputCls}
            >
              <option value="MALAM">Tidur Malam</option>
              <option value="SIANG">Tidur Siang</option>
            </select>
          </div>
        </div>

        {sleepError && (
          <p className="text-xs text-red-600 border border-red-200 bg-red-50 px-3 py-2">
            {sleepError}
          </p>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="text-xs text-slate-500">
            Contoh: tidur Jumat 23:00, bangun Sabtu 05:00 → tercatat Sabtu.
          </p>
          <button
            onClick={handleAddSleep}
            disabled={savingSleep}
            className="px-4 py-2 rounded-none bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            {savingSleep ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            Tambah Tidur
          </button>
        </div>
      </div>

      <div className="bg-white rounded-none border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-none flex items-center justify-center bg-emerald-600 text-white">
            <ActivityIcon className="w-5 h-5" />
          </span>
          <div>
            <h2 className="font-semibold text-slate-900">Olahraga Lain</h2>
            <p className="text-xs text-slate-500">
              Selain gym • Total {formatDurasi(totalOlahraga)}
            </p>
          </div>
        </div>

        {activities.length > 0 && (
          <div className="divide-y divide-slate-100 border border-slate-200">
            {activities.map((a) => (
              <div
                key={a.id}
                className="px-3.5 py-3 grid grid-cols-[1fr_auto_2rem] items-center gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.12em] px-1.5 py-0.5 border border-emerald-600 bg-emerald-600 text-white">
                      {INTENSITAS_LABEL[a.intensitas] ?? a.intensitas}
                    </span>
                    <p className="text-sm font-medium text-slate-800 truncate">
                      {a.nama}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500 truncate">
                    {a.durasiMenit} menit
                    {a.catatan ? ` • ${a.catatan}` : ""}
                  </p>
                </div>
                <span className="text-xs font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                  {formatDurasi(a.durasiMenit)}
                </span>
                <div className="flex items-center justify-self-end">
                  <button
                    onClick={() => setEditingActivity(a)}
                    className="w-8 h-8 flex items-center justify-center text-slate-400 hover:bg-emerald-50 hover:text-emerald-600"
                    aria-label="Ubah olahraga"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteActivity(a.id)}
                    className="w-8 h-8 flex items-center justify-center text-slate-400 hover:bg-red-50 hover:text-red-600"
                    aria-label="Hapus olahraga"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="grid sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Olahraga
            </label>
            <select
              value={actNama}
              onChange={(e) => setActNama(e.target.value)}
              className={inputCls}
            >
              {OLAHRAGA.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>
          {actNama === "Lainnya" && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Nama Olahraga
              </label>
              <input
                value={actNamaLain}
                onChange={(e) => setActNamaLain(e.target.value)}
                placeholder="Contoh: Panjat Tebing"
                className={inputCls}
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Durasi (menit)
            </label>
            <input
              type="number"
              min={1}
              max={600}
              value={actDurasi}
              onChange={(e) => setActDurasi(e.target.value)}
              placeholder="60"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Intensitas
            </label>
            <select
              value={actIntensitas}
              onChange={(e) =>
                setActIntensitas(e.target.value as "RINGAN" | "SEDANG" | "BERAT")
              }
              className={inputCls}
            >
              <option value="RINGAN">Ringan</option>
              <option value="SEDANG">Sedang</option>
              <option value="BERAT">Berat</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Catatan (opsional)
            </label>
            <input
              value={actCatatan}
              onChange={(e) => setActCatatan(e.target.value)}
              placeholder="Contoh: 5 km"
              className={inputCls}
            />
          </div>
        </div>

        {actError && (
          <p className="text-xs text-red-600 border border-red-200 bg-red-50 px-3 py-2">
            {actError}
          </p>
        )}

        <div className="flex justify-end">
          <button
            onClick={handleAddActivity}
            disabled={savingAct}
            className="px-4 py-2 rounded-none bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            {savingAct ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            Tambah Olahraga
          </button>
        </div>
      </div>

      <div className="bg-white rounded-none border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-none flex items-center justify-center bg-emerald-600 text-white">
            <Scale className="w-5 h-5" />
          </span>
          <div>
            <h2 className="font-semibold text-slate-900">Timbang Berat Badan</h2>
            <p className="text-xs text-slate-500">
              Catat berat badan pada tanggal ini
            </p>
          </div>
        </div>
        <div className="flex gap-2 items-end">
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Berat Badan (kg)
            </label>
            <input
              type="number"
              step="0.1"
              min={20}
              max={300}
              value={bbInput}
              onChange={(e) => setBbInput(e.target.value)}
              placeholder="65.5"
              className={inputCls}
            />
          </div>
          <button
            onClick={handleSaveBb}
            disabled={savingBb || !bbInput}
            className="px-4 py-2 rounded-none bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-2"
          >
            {savingBb && <Loader2 className="w-4 h-4 animate-spin" />}
            Simpan BB
          </button>
        </div>
        {log?.weighIn && (
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <p className="text-xs text-emerald-700 flex items-center gap-1">
              <Check className="w-3.5 h-3.5" /> Tersimpan: {log.weighIn.bbKg} kg
            </p>
            <button
              onClick={handleDeleteBb}
              className="text-xs text-slate-400 hover:text-red-600 underline"
            >
              Hapus
            </button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-none border border-slate-200 p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span
              className={`w-10 h-10 rounded-none flex items-center justify-center ${
                isGym ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-500"
              }`}
            >
              <Dumbbell className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-semibold text-slate-900">
                Gym {tanggal === getTodayString() ? "Hari Ini" : formatTanggalIndo(tanggal)}
              </h2>
              <p className="text-xs text-slate-500">
                Aktifkan untuk isi catatan workout & berat badan
              </p>
            </div>
          </div>
          <div className="flex border-2 border-slate-900 dark:border-slate-200 shrink-0">
            <button
              onClick={() => handleToggleGym(true)}
              disabled={savingLog}
              className={`px-4 py-2 text-[11px] font-bold uppercase tracking-[0.12em] transition-colors disabled:opacity-60 ${
                isGym
                  ? "bg-emerald-600 text-white"
                  : "text-slate-500 hover:bg-slate-100"
              }`}
            >
              Ya
            </button>
            <button
              onClick={() => handleToggleGym(false)}
              disabled={savingLog}
              className={`px-4 py-2 text-[11px] font-bold uppercase tracking-[0.12em] border-l-2 border-slate-900 dark:border-slate-200 transition-colors disabled:opacity-60 ${
                !isGym
                  ? "bg-slate-900 text-white dark:bg-slate-200 dark:text-slate-900"
                  : "text-slate-500 hover:bg-slate-100"
              }`}
            >
              Tidak
            </button>
          </div>
        </div>

        {isGym && (
          <div className="pt-2 border-t border-slate-100">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Catatan Workout (opsional)
            </label>
            <textarea
              value={catatanWorkout}
              onChange={(e) => setCatatanWorkout(e.target.value)}
              rows={2}
              placeholder="Contoh: Bench press 4x8 @ 50kg, squat 3x10 @ 60kg"
              className={inputCls}
            />
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-slate-100">
          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Catatan Harian (opsional)
            </label>
            <input
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Contoh: tidur kurang, agak lemas"
              className={inputCls}
            />
          </div>
          <button
            onClick={() => saveLog()}
            disabled={savingLog}
            className="self-end px-4 py-2.5 rounded-none border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {savingLog ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Simpan Catatan
          </button>
        </div>
      </div>

      {editingEntry && (
        <EditFoodDialog
          entry={editingEntry}
          onSave={handleSaveEntryEdit}
          onClose={() => setEditingEntry(null)}
        />
      )}
      {editingSleep && (
        <EditSleepDialog
          sleep={editingSleep}
          onSave={handleSaveSleepEdit}
          onClose={() => setEditingSleep(null)}
        />
      )}
      {editingActivity && (
        <EditActivityDialog
          activity={editingActivity}
          onSave={handleSaveActivityEdit}
          onClose={() => setEditingActivity(null)}
        />
      )}
      {showPicker && (
        <AddFoodDialog
          onAdd={handleAddFood}
          onClose={() => setShowPicker(false)}
          defaultJenisMakan={"SIANG" as JenisMakan}
        />
      )}
    </div>
  );
}
