"use client";

import { useState } from "react";
import { Calculator, Loader2, Plus, Sparkles, X } from "lucide-react";
import {
  hitungNutrisiDariGram,
  JENIS_MAKAN_LABEL,
  type JenisMakan,
} from "@/lib/calc";

export interface EntryPayload {
  namaSnapshot: string;
  gram: number;
  jenisMakan: JenisMakan;
  kaloriPer100g: number;
  proteinPer100g: number;
  karboPer100g: number;
  lemakPer100g: number;
}

interface Estimasi {
  nama: string;
  kaloriPer100g: number;
  proteinPer100g: number;
  karboPer100g: number;
  lemakPer100g: number;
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
  const [gram, setGram] = useState("");
  const [jenisMakan, setJenisMakan] = useState<JenisMakan>(defaultJenisMakan);
  const [estimasi, setEstimasi] = useState<Estimasi | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const gramNum = Number(gram);
  const nutrisi =
    estimasi && Number.isFinite(gramNum) && gramNum > 0
      ? hitungNutrisiDariGram({
          gram: gramNum,
          kaloriPer100g: estimasi.kaloriPer100g,
          proteinPer100g: estimasi.proteinPer100g,
          karboPer100g: estimasi.karboPer100g,
          lemakPer100g: estimasi.lemakPer100g,
        })
      : null;

  async function handleEstimasi() {
    if (nama.trim().length < 3) {
      setAiMessage("Tulis nama makanan minimal 3 karakter");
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
        setAiMessage(data.error || "Gagal menghitung dengan AI");
      } else {
        setEstimasi(data.estimate);
        setAiMessage(
          data.estimate.catatan
            ? `Estimasi Gemini: ${data.estimate.catatan}`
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
    setError("");
    if (!estimasi) {
      setError("Hitung dulu nilai gizinya dengan AI");
      return;
    }
    if (!Number.isFinite(gramNum) || gramNum <= 0) {
      setError("Isi jumlah gram dengan benar");
      return;
    }
    setSaving(true);
    try {
      await onAdd({
        namaSnapshot: nama.trim() || estimasi.nama,
        gram: gramNum,
        jenisMakan,
        kaloriPer100g: estimasi.kaloriPer100g,
        proteinPer100g: estimasi.proteinPer100g,
        karboPer100g: estimasi.karboPer100g,
        lemakPer100g: estimasi.lemakPer100g,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah makanan");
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
      <div className="relative w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-none shadow-xl p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-900">Tambah Makanan</h2>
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
              Makanan apa yang kamu makan?
            </label>
            <input
              value={nama}
              onChange={(e) => {
                setNama(e.target.value);
                setEstimasi(null);
                setAiMessage("");
              }}
              placeholder="Contoh: nasi putih 200 gram + ayam goreng paha"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Jumlah (gram)
              </label>
              <input
                type="number"
                min={1}
                step="1"
                value={gram}
                onChange={(e) => setGram(e.target.value)}
                placeholder="200"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Waktu Makan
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

          {aiMessage && (
            <p className="text-xs text-emerald-700">{aiMessage}</p>
          )}

          {estimasi && (
            <div className="p-4 rounded-none border border-emerald-200 bg-emerald-50/70 space-y-3">
              <p className="text-sm font-semibold text-emerald-800">
                {estimasi.nama}
              </p>
              <p className="text-xs text-slate-600">
                Per 100 g: {estimasi.kaloriPer100g} kkal • P{" "}
                {estimasi.proteinPer100g}g • K {estimasi.karboPer100g}g • L{" "}
                {estimasi.lemakPer100g}g
              </p>
              {nutrisi ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="bg-white p-2 border border-emerald-100">
                    <p className="text-[11px] text-slate-500">Kalori</p>
                    <p className="font-semibold text-sm text-emerald-700">
                      {nutrisi.kalori}
                    </p>
                  </div>
                  <div className="bg-white p-2 border border-emerald-100">
                    <p className="text-[11px] text-slate-500">Protein</p>
                    <p className="font-semibold text-sm text-emerald-700">
                      {nutrisi.protein}g
                    </p>
                  </div>
                  <div className="bg-white p-2 border border-emerald-100">
                    <p className="text-[11px] text-slate-500">Karbo</p>
                    <p className="font-semibold text-sm text-emerald-700">
                      {nutrisi.karbo}g
                    </p>
                  </div>
                  <div className="bg-white p-2 border border-emerald-100">
                    <p className="text-[11px] text-slate-500">Lemak</p>
                    <p className="font-semibold text-sm text-emerald-700">
                      {nutrisi.lemak}g
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <Calculator className="w-3.5 h-3.5" />
                  Isi jumlah gram untuk melihat total.
                </p>
              )}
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
              disabled={saving || !nutrisi}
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
