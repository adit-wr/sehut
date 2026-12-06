"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Sparkles, X } from "lucide-react";
import { JENIS_MAKAN_LABEL, type JenisMakan } from "@/lib/calc";
import { bolehKirim } from "@/lib/throttle";
import { Countdown } from "@/components/Countdown";

export interface EntryPayload {
  namaSnapshot: string;
  jenisMakan: JenisMakan;
  kalori: number;
  protein: number;
  karbo: number;
  lemak: number;
}

interface EstimasiItem {
  nama: string;
  jumlah: string;
  gram: number;
  kalori: number;
  protein: number;
  karbo: number;
  lemak: number;
}

interface Estimasi {
  nama: string;
  items?: EstimasiItem[];
  kalori: number;
  protein: number;
  karbo: number;
  lemak: number;
  catatan?: string;
}

export function AddFoodDialog({
  onAdd,
  onClose,
  defaultJenisMakan = "SIANG",
}: {
  onAdd: (payload: EntryPayload) => Promise<void>;
  onClose: () => void;
  defaultJenisMakan?: JenisMakan;
}) {
  const [nama, setNama] = useState("");
  const [jenisMakan, setJenisMakan] = useState<JenisMakan>(defaultJenisMakan);
  const [estimasi, setEstimasi] = useState<Estimasi | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [riwayat, setRiwayat] = useState<Estimasi[]>([]);
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);

  // Saran dari riwayat asupan sendiri (menghemat kuota AI)
  useEffect(() => {
    const q = nama.trim();
    if (q.length < 2) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/foods/history?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        if (active && res.ok) {
          setRiwayat(
            (data.items ?? []).map(
              (i: {
                namaSnapshot: string;
                kalori: number;
                protein: number;
                karbo: number;
                lemak: number;
              }) => ({
                nama: i.namaSnapshot,
                kalori: i.kalori,
                protein: i.protein,
                karbo: i.karbo,
                lemak: i.lemak,
              })
            )
          );
        }
      } catch {
        // abaikan
      }
    }, 350);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [nama]);

  function pilihRiwayat(item: Estimasi) {
    setNama(item.nama);
    setEstimasi(item);
    setRiwayat([]);
    setAiMessage("Dari riwayat asupanmu — tidak memakai kuota AI.");
  }

  async function handleEstimasi() {
    if (!bolehKirim("entry-ai")) return;
    if (nama.trim().length < 3) {
      setAiMessage("Tulis asupan minimal 3 karakter");
      return;
    }
    setAiLoading(true);
    setAiMessage("");
    setEstimasi(null);
    try {
      const res = await fetch("/api/ai/food", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: nama }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 429) {
          const retry = Number(res.headers.get("Retry-After")) || 60;
          setCooldownUntil(Date.now() + retry * 1000);
        }
        setAiMessage(data.error || "Gagal menghitung dengan AI");
      } else {
        setEstimasi(data.estimate);
        setAiMessage(
          data.estimate.catatan
            ? `Asumsi Gemini: ${data.estimate.catatan}`
            : "Estimasi Gemini siap. Periksa hasilnya sebelum menambahkan."
        );
      }
    } catch {
      setAiMessage("Terjadi kesalahan jaringan");
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSubmit() {
    if (!bolehKirim("entry-add")) return;
    setError("");
    if (!estimasi) {
      setError("Hitung dulu nilai gizinya dengan AI");
      return;
    }
    setSaving(true);
    try {
      await onAdd({
        namaSnapshot: estimasi.nama || nama.trim(),
        jenisMakan,
        kalori: estimasi.kalori,
        protein: estimasi.protein,
        karbo: estimasi.karbo,
        lemak: estimasi.lemak,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah asupan");
    } finally {
      setSaving(false);
    }
  }

  const inputCls =
    "w-full px-3 py-2 rounded-none border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm bg-white";

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <button
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-label="Tutup"
      />
      <div className="relative w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-none p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-900">Tambah Asupan</h2>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-100"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-none bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Apa yang kamu konsumsi?
            </label>
            <textarea
              value={nama}
              onChange={(e) => {
                setNama(e.target.value);
                setEstimasi(null);
                setAiMessage("");
              }}
              rows={3}
              placeholder="Contoh: nasi 750 gram, 2 butir telur, 1 indomie cabe ijo"
              className={`${inputCls} resize-none`}
            />
            <p className="text-xs text-slate-500 mt-1">
              Tulis semua asupan sekaligus (makanan, minuman, suplemen) beserta jumlahnya. AI akan
              menghitung total kalori dan makronya.
            </p>
            {riwayat.length > 0 && nama.trim().length >= 2 && (
              <div className="mt-2 border border-slate-200 divide-y divide-slate-100">
                <p className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 bg-slate-50">
                  Riwayat asupanmu
                </p>
                {riwayat.map((item, i) => (
                  <button
                    key={`${item.nama}-${i}`}
                    type="button"
                    onClick={() => pilihRiwayat(item)}
                    className="w-full text-left px-2.5 py-2 text-sm hover:bg-emerald-50 flex items-center justify-between gap-3"
                  >
                    <span className="truncate text-slate-700">{item.nama}</span>
                    <span className="text-xs text-slate-500 tabular-nums shrink-0">
                      {Math.round(item.kalori)} kkal
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Waktu
            </label>
            <select
              value={jenisMakan}
              onChange={(e) => setJenisMakan(e.target.value as JenisMakan)}
              className={inputCls}
            >
              {(Object.keys(JENIS_MAKAN_LABEL) as JenisMakan[]).map((key) => (
                <option key={key} value={key}>
                  {JENIS_MAKAN_LABEL[key]}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleEstimasi}
            disabled={aiLoading}
            className="w-full py-2.5 px-4 rounded-none bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            {aiLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            Hitung Kalori & Makro dengan AI
          </button>
          <div className="border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] leading-relaxed text-emerald-800">
            <strong className="font-bold uppercase tracking-[0.08em]">
              Token AI dibatasi.
            </strong>{" "}
            Tulis singkat dan relevan, misalnya “nasi 200g, 2 telur, 1 indomie”.
            Input di luar konteks gizi akan dijeda 10 menit.
          </div>

          {aiMessage && <p className="text-xs text-emerald-700">{aiMessage}</p>}
          {cooldownUntil && (
            <p className="text-xs text-red-600 flex items-center gap-1.5 border border-red-200 bg-red-50 px-3 py-2">
              AI dijeda sementara: <Countdown until={cooldownUntil} />
            </p>
          )}

          {estimasi && (
            <div className="p-4 rounded-none border border-emerald-200 bg-emerald-50 space-y-3">
              <p className="text-sm font-semibold text-emerald-800">
                {estimasi.nama}
              </p>
              {estimasi.items && estimasi.items.length > 0 && (
                <div className="divide-y divide-emerald-100 border border-emerald-200 bg-white">
                  {estimasi.items.map((item, i) => (
                    <div
                      key={`${item.nama}-${i}`}
                      className="px-2.5 py-2 flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-800 truncate">
                          {item.nama}
                        </p>
                        {item.jumlah && (
                          <p className="text-slate-500">{item.jumlah}</p>
                        )}
                      </div>
                      <span className="tabular-nums font-semibold text-slate-700 shrink-0">
                        {Math.round(item.kalori)} kkal
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="bg-white p-2 border border-emerald-100">
                  <p className="text-[11px] text-slate-500">Kalori</p>
                  <p className="font-semibold text-sm text-emerald-700">
                    {estimasi.kalori}
                  </p>
                </div>
                <div className="bg-white p-2 border border-emerald-100">
                  <p className="text-[11px] text-slate-500">Protein</p>
                  <p className="font-semibold text-sm text-emerald-700">
                    {estimasi.protein}g
                  </p>
                </div>
                <div className="bg-white p-2 border border-emerald-100">
                  <p className="text-[11px] text-slate-500">Karbo</p>
                  <p className="font-semibold text-sm text-emerald-700">
                    {estimasi.karbo}g
                  </p>
                </div>
                <div className="bg-white p-2 border border-emerald-100">
                  <p className="text-[11px] text-slate-500">Lemak</p>
                  <p className="font-semibold text-sm text-emerald-700">
                    {estimasi.lemak}g
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-none border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              onClick={handleSubmit}
              disabled={saving || !estimasi}
              className="flex-1 py-2.5 px-4 rounded-none bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              Tambahkan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
