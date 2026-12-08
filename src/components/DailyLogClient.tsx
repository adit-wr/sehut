"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Beef,
  CalendarDays,
  Droplet,
  Flame,
  Wheat,
  Check,
} from "lucide-react";
import {
  encodeCatatanAktivitas,
  formatTanggalIndo,
  getTodayString,
  type JenisMakan,
} from "@/lib/calc";
import { AddFoodDialog, type EntryPayload } from "./AddFoodDialog";
import { AddActivityDialog } from "./AddActivityDialog";
import { AddSleepDialog } from "./AddSleepDialog";
import { SleepSection } from "./log/SleepSection";
import type { ActivityEntry, Entry, LogData, SleepEntry } from "./log/types";
import { AsupanSection } from "./log/AsupanSection";
import { ActivitySection } from "./log/ActivitySection";
import { WeighInSection } from "./log/WeighInSection";
import { NotesSection } from "./log/NotesSection";
import { konfirmasi } from "@/lib/alert";
import { EditFoodDialog } from "./EditFoodDialog";
import { EditSleepDialog } from "./EditSleepDialog";
import { EditActivityDialog } from "./EditActivityDialog";

export function DailyLogClient({
  initialTanggal,
  initialLog,
  targetKalori,
  targetProteinG,
  targetKarboG,
  targetLemakG,
}: {
  initialTanggal: string;
  initialLog: LogData | null;
  targetKalori: number;
  targetProteinG: number;
  targetKarboG: number;
  targetLemakG: number;
}) {
  const [tanggal, setTanggal] = useState(initialTanggal);
  const [log, setLog] = useState<LogData | null>(initialLog);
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
  const [copying, setCopying] = useState(false);
  const [busyEntryId, setBusyEntryId] = useState<string | null>(null);
  const [menyimpanAsupan, setMenyimpanAsupan] = useState(false);
  const [menyimpanOlahraga, setMenyimpanOlahraga] = useState(false);
  const [menyimpanTidur, setMenyimpanTidur] = useState(false);
  const [busySleepId, setBusySleepId] = useState<string | null>(null);
  const [busyActivityId, setBusyActivityId] = useState<string | null>(null);
  const [showSleepDialog, setShowSleepDialog] = useState(false);
  const [showActivityDialog, setShowActivityDialog] = useState(false);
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

  async function muatUlangLog(t: string) {
    const data = await fetch(`/api/logs?tanggal=${t}`).then((r) => r.json());
    if (data?.log !== undefined) setLog(data.log);
  }

  const entries = useMemo(() => log?.entries ?? [], [log]);
  const sleeps = useMemo(() => log?.sleeps ?? [], [log]);
  const activities = useMemo(() => log?.activities ?? [], [log]);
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

  async function saveLog(overrides?: { note?: string }): Promise<boolean> {
    setSavingLog(true);
    setError("");
    try {
      const res = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tanggal,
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

  async function handleAddSleep(payload: {
    mulai: string;
    bangun: string;
    tipe: "MALAM" | "SIANG";
  }) {
    setMenyimpanTidur(true);
    try {
    const res = await fetch("/api/sleep", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Gagal menyimpan tidur");

    setShowSleepDialog(false);
    if (data.tanggal === tanggal) {
      if (log) {
        setLog({
          ...log,
          sleeps: [...(log.sleeps ?? []), data.sleep].sort((a, b) =>
            a.mulai.localeCompare(b.mulai)
          ),
        });
      } else {
        setLoading(true);
        await muatUlangLog(tanggal);
        setLoading(false);
      }
      setNotice("Jadwal tidur tersimpan");
      setTimeout(() => setNotice(""), 2500);
    } else {
      setNotice(
        `Tidur dicatat pada tanggal bangun: ${formatTanggalIndo(data.tanggal)}`
      );
      setTanggal(data.tanggal);
    }
    } finally {
      setMenyimpanTidur(false);
    }
  }

  async function handleAddActivity(payload: {
    nama: string;
    durasiMenit: number;
    intensitas: string;
    detail: string;
    kaloriTerbakar: number;
  }) {
    setMenyimpanOlahraga(true);
    try {
    const res = await fetch("/api/activities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tanggal,
        nama: payload.nama,
        durasiMenit: payload.durasiMenit,
        intensitas: payload.intensitas,
        catatan: encodeCatatanAktivitas(payload.kaloriTerbakar, payload.detail),
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Gagal menyimpan olahraga");
    if (log) {
      setLog({
        ...log,
        activities: [...(log.activities ?? []), data.activity],
      });
    } else {
      setLoading(true);
      await muatUlangLog(tanggal);
      setLoading(false);
    }
    setShowActivityDialog(false);
    setNotice("Olahraga tersimpan");
    setTimeout(() => setNotice(""), 2500);
    } finally {
      setMenyimpanOlahraga(false);
    }
  }

  async function handleDeleteActivity(id: string) {
    if (busyActivityId) return;
    if (!(await konfirmasi("Catatan olahraga ini akan dihapus.", "Hapus olahraga?"))) return;
    setBusyActivityId(id);
    try {
      const res = await fetch(`/api/activities/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menghapus olahraga");
        return;
      }
      setLog((prev) =>
        prev
          ? { ...prev, activities: prev.activities.filter((a) => a.id !== id) }
          : prev
      );
    } catch {
      setError("Gagal menghapus olahraga");
    } finally {
      setBusyActivityId(null);
    }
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
    if (busySleepId) return;
    if (!(await konfirmasi("Catatan tidur ini akan dihapus.", "Hapus tidur?"))) return;
    setBusySleepId(id);
    try {
      const res = await fetch(`/api/sleep/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menghapus tidur");
        return;
      }
      setLog((prev) =>
        prev ? { ...prev, sleeps: prev.sleeps.filter((s) => s.id !== id) } : prev
      );
    } catch {
      setError("Gagal menghapus tidur");
    } finally {
      setBusySleepId(null);
    }
  }

  async function handleAddFood(payload: EntryPayload) {
    setError("");
    setMenyimpanAsupan(true);
    try {
    const res = await fetch("/api/logs/entries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, tanggal }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Gagal menambah asupan");
    if (log) {
      setLog({ ...log, entries: [...log.entries, data.entry] });
    } else {
      setLoading(true);
      await muatUlangLog(tanggal);
      setLoading(false);
    }
    setShowPicker(false);
    } finally {
      setMenyimpanAsupan(false);
    }
  }

  async function handleDeleteEntry(id: string) {
    if (busyEntryId) return;
    if (!(await konfirmasi("Entri asupan ini akan dihapus.", "Hapus asupan?"))) return;
    setBusyEntryId(id);
    try {
      const res = await fetch(`/api/logs/entries/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menghapus entri");
        return;
      }
      setLog((prev) =>
        prev ? { ...prev, entries: prev.entries.filter((e) => e.id !== id) } : prev
      );
    } catch {
      setError("Gagal menghapus entri");
    } finally {
      setBusyEntryId(null);
    }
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
    if (copying) return;
    setError("");
    setNotice("");
    setCopying(true);
    try {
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
      setNotice(
        data.copied > 0
          ? `${data.copied} asupan disalin dari kemarin`
          : "Asupan kemarin sudah ada semua, tidak ada yang disalin ulang"
      );
      setTimeout(() => setNotice(""), 2500);
    } catch {
      setError("Gagal menyalin log");
    } finally {
      setCopying(false);
    }
  }

  const grouped = useMemo(() => {
    const groups: Record<string, Entry[]> = {};
    for (const e of entries) {
      (groups[e.jenisMakan] ??= []).push(e);
    }
    return groups;
  }, [entries]);


  return (
    <div className="space-y-5">
      <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black uppercase tracking-tight text-slate-900">Log Harian</h1>
            <p className="text-slate-600 text-sm mt-1">
            Catat makanan, minuman, atau suplemen (nama + gram). Kalori dan makro
            dihitung otomatis dengan bantuan AI.
          </p>
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <CalendarDays className="w-4 h-4 text-slate-500 shrink-0" />
            <input
              type="date"
              value={tanggal}
              max={getTodayString()}
              style={{ minWidth: 0 }}
              onChange={(e) => {
                const value = e.target.value;
                setTanggal(value > getTodayString() ? getTodayString() : value);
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

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            {
              label: "Kalori",
              value: `${Math.round(totals.kalori)}`,
              target: `${targetKalori} kkal`,
              icon: Flame,
              color: "text-emerald-700",
              box: "bg-emerald-50 border-emerald-100",
            },
            {
              label: "Protein",
              value: `${Math.round(totals.protein)}g`,
              target: `${targetProteinG}g`,
              icon: Beef,
              color: "text-emerald-700",
              box: "bg-emerald-50 border-emerald-100",
            },
            {
              label: "Karbo",
              value: `${Math.round(totals.karbo)}g`,
              target: `${targetKarboG}g`,
              icon: Wheat,
              color: "text-emerald-700",
              box: "bg-emerald-50 border-emerald-100",
            },
            {
              label: "Lemak",
              value: `${Math.round(totals.lemak)}g`,
              target: `${targetLemakG}g`,
              icon: Droplet,
              color: "text-red-700",
              box: "bg-red-50 border-red-200",
            },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.label} className={`p-3 rounded-none border ${m.box}`}>
                <p className="text-xs text-slate-600 flex items-center gap-1.5">
                  <Icon className="w-3.5 h-3.5" /> {m.label}
                </p>
                <p className={`text-lg font-bold ${m.color}`}>
                  {m.value}
                  <span className="text-xs font-normal text-slate-500">
                    {" "}
                    / {m.target}
                  </span>
                </p>
              </div>
            );
          })}
        </div>
      </div>

      <AsupanSection
        tanggal={tanggal}
        entries={entries}
        grouped={grouped}
        loading={loading}
        onCopyYesterday={handleCopyYesterday}
        copying={copying}
        onAdd={() => setShowPicker(true)}
        onEdit={setEditingEntry}
        onDelete={handleDeleteEntry}
        busyId={busyEntryId}
        saving={menyimpanAsupan}
      />

      <SleepSection
        tanggal={tanggal}
        sleeps={sleeps}
        loading={loading}
        busyId={busySleepId}
        onAdd={() => setShowSleepDialog(true)}
        onEdit={setEditingSleep}
        onDelete={handleDeleteSleep}
        saving={menyimpanTidur}
      />

      <ActivitySection
        tanggal={tanggal}
        activities={activities}
        onAdd={() => setShowActivityDialog(true)}
        onEdit={setEditingActivity}
        onDelete={handleDeleteActivity}
        busyId={busyActivityId}
        saving={menyimpanOlahraga}
        loading={loading}
      />

      <WeighInSection
        weighIn={log?.weighIn ?? null}
        bbInput={bbInput}
        savingBb={savingBb}
        onInput={setBbInput}
        onSave={handleSaveBb}
        onDelete={handleDeleteBb}
        loading={loading}
      />

      <NotesSection
        catatan={catatan}
        saving={savingLog}
        onChange={setCatatan}
        onSave={() => saveLog()}
        loading={loading}
      />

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
      {showSleepDialog && (
        <AddSleepDialog
          onAdd={handleAddSleep}
          onClose={() => setShowSleepDialog(false)}
        />
      )}
      {showActivityDialog && (
        <AddActivityDialog
          onAdd={handleAddActivity}
          onClose={() => setShowActivityDialog(false)}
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
