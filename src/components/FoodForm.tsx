"use client";

import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import type { SatuanMakanan } from "@/lib/calc";

export interface FoodPayload {
  nama: string;
  kaloriPer100g: number;
  proteinPer100g: number;
  karboPer100g: number;
  lemakPer100g: number;
  gramPerPorsi: number | null;
  gramPerButir: number | null;
  gramPerSdm: number | null;
}

interface FoodFormProps {
  initial?: FoodPayload & { id?: string };
  onSubmit: (payload: FoodPayload) => Promise<void>;
  onCancel: () => void;
  showAi?: boolean;
}

const inputCls =
  "w-full px-3 py-2 rounded-none border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm bg-white";

export function FoodForm({
  initial,
  onSubmit,
  onCancel,
  showAi = true,
}: FoodFormProps) {
  const [form, setForm] = useState<FoodPayload>({
    nama: initial?.nama ?? "",
    kaloriPer100g: initial?.kaloriPer100g ?? 0,
    proteinPer100g: initial?.proteinPer100g ?? 0,
    karboPer100g: initial?.karboPer100g ?? 0,
    lemakPer100g: initial?.lemakPer100g ?? 0,
    gramPerPorsi: initial?.gramPerPorsi ?? null,
    gramPerButir: initial?.gramPerButir ?? null,
    gramPerSdm: initial?.gramPerSdm ?? null,
  });
  const [aiQuery, setAiQuery] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function setField<K extends keyof FoodPayload>(key: K, value: FoodPayload[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleAi() {
    if (aiQuery.trim().length < 3) {
      setAiMessage("Tulis dulu nama makanannya, misal: ayam geprek paha 1 potong");
      return;
    }
    setAiLoading(true);
    setAiMessage("");
    try {
      const res = await fetch("/api/ai/food", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: aiQuery }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiMessage(data.error || "Gagal estimasi");
      } else {
        const e = data.estimate;
        setForm({
          nama: e.nama,
          kaloriPer100g: e.kaloriPer100g,
          proteinPer100g: e.proteinPer100g,
          karboPer100g: e.karboPer100g,
          lemakPer100g: e.lemakPer100g,
          gramPerPorsi: e.gramPerPorsi,
          gramPerButir: e.gramPerButir,
          gramPerSdm: e.gramPerSdm,
        });
        setAiMessage(
          e.catatan
            ? `Estimasi Gemini: ${e.catatan}. Periksa lagi angkanya sebelum simpan.`
            : "Estimasi Gemini siap. Periksa lagi angkanya sebelum simpan."
        );
      }
    } catch {
      setAiMessage("Terjadi kesalahan jaringan");
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.nama.trim()) {
      setError("Nama makanan wajib diisi");
      return;
    }
    setSaving(true);
    try {
      await onSubmit(form);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {showAi && (
        <div className="p-3 rounded-none bg-violet-50 border border-violet-200">
          <label className="block text-xs font-semibold text-violet-800 mb-1">
            <Sparkles className="w-3.5 h-3.5 inline mr-1" />
            Bantu isi pakai Gemini AI (opsional)
          </label>
          <div className="flex gap-2">
            <input
              value={aiQuery}
              onChange={(e) => setAiQuery(e.target.value)}
              placeholder="Contoh: ayam geprek paha 1 potong"
              className={inputCls}
            />
            <button
              type="button"
              onClick={handleAi}
              disabled={aiLoading}
              className="shrink-0 px-3 py-2 rounded-none bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 disabled:opacity-60 flex items-center gap-1.5"
            >
              {aiLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Estimasi
            </button>
          </div>
          {aiMessage && (
            <p className="text-xs text-violet-700 mt-2">{aiMessage}</p>
          )}
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Nama Makanan
        </label>
        <input
          value={form.nama}
          onChange={(e) => setField("nama", e.target.value)}
          placeholder="Contoh: Nasi Putih (Matang)"
          className={inputCls}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Kalori / 100g
          </label>
          <input
            type="number"
            min={0}
            step="0.1"
            value={form.kaloriPer100g}
            onChange={(e) => setField("kaloriPer100g", Number(e.target.value))}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Protein / 100g
          </label>
          <input
            type="number"
            min={0}
            step="0.1"
            value={form.proteinPer100g}
            onChange={(e) => setField("proteinPer100g", Number(e.target.value))}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Karbo / 100g
          </label>
          <input
            type="number"
            min={0}
            step="0.1"
            value={form.karboPer100g}
            onChange={(e) => setField("karboPer100g", Number(e.target.value))}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Lemak / 100g
          </label>
          <input
            type="number"
            min={0}
            step="0.1"
            value={form.lemakPer100g}
            onChange={(e) => setField("lemakPer100g", Number(e.target.value))}
            className={inputCls}
          />
        </div>
      </div>

      <div className="pt-2 border-t border-slate-200">
        <p className="text-xs text-slate-500 mb-2">
          Konversi satuan (opsional, kosongkan jika tidak relevan):
        </p>
        <div className="grid grid-cols-3 gap-3">
          {(["gramPerPorsi", "gramPerButir", "gramPerSdm"] as const).map(
            (key) => (
              <div key={key}>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {key === "gramPerPorsi"
                    ? "1 porsi = ... g"
                    : key === "gramPerButir"
                      ? "1 butir = ... g"
                      : "1 sdm = ... g"}
                </label>
                <input
                  type="number"
                  min={0}
                  value={form[key] ?? ""}
                  onChange={(e) =>
                    setField(key, e.target.value === "" ? null : Number(e.target.value))
                  }
                  className={inputCls}
                />
              </div>
            )
          )}
        </div>
      </div>

      <div className="flex gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-none border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={saving}
          className="flex-1 py-2 px-4 rounded-none bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          Simpan Makanan
        </button>
      </div>
    </form>
  );
}

export function satuanLabelToKey(label: string): SatuanMakanan {
  switch (label) {
    case "porsi":
      return "PORSI";
    case "butir":
      return "BUTIR";
    case "sdm":
      return "SDM";
    default:
      return "GRAM";
  }
}
