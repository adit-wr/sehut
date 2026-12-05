"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Plus, Search, Sparkles, X } from "lucide-react";
import {
  hitungNutrisiDariGram,
  JENIS_MAKAN_LABEL,
  konversiKeGram,
  SATUAN_LABEL,
  type JenisMakan,
  type SatuanMakanan,
} from "@/lib/calc";
import type { FoodItem } from "./FoodLibrary";

export interface EntryPayload {
  foodId: string | null;
  namaSnapshot: string;
  jumlah: number;
  satuan: SatuanMakanan;
  jenisMakan: JenisMakan;
  gramDihitung: number;
  kalori: number;
  protein: number;
  karbo: number;
  lemak: number;
  gramPerPorsi: number | null;
  gramPerButir: number | null;
  gramPerSdm: number | null;
  kaloriPer100g: number;
  proteinPer100g: number;
  karboPer100g: number;
  lemakPer100g: number;
}

export function FoodPicker({
  onAdd,
  onClose,
  defaultJenisMakan = "SIANG",
}: {
  onAdd: (payload: EntryPayload) => Promise<void>;
  onClose: () => void;
  defaultJenisMakan?: JenisMakan;
}) {
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [query, setQuery] = useState("");
  const [loadingFoods, setLoadingFoods] = useState(false);
  const [selected, setSelected] = useState<FoodItem | null>(null);
  const [jumlah, setJumlah] = useState("1");
  const [satuan, setSatuan] = useState<SatuanMakanan>("PORSI");
  const [jenisMakan, setJenisMakan] = useState<JenisMakan>(defaultJenisMakan);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [aiQuery, setAiQuery] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState("");
  const [manualFood, setManualFood] = useState<FoodItem | null>(null);

  useEffect(() => {
    let active = true;
    const timeout = setTimeout(async () => {
      if (active) setLoadingFoods(true);
      try {
        const res = await fetch(`/api/foods?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        if (active && res.ok) setFoods(data.foods);
      } catch {
        // biarkan state tetap
      } finally {
        if (active) setLoadingFoods(false);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [query]);

  const current = selected ?? manualFood;

  const availableUnits: SatuanMakanan[] = useMemo(() => {
    if (!current) return ["GRAM"];
    const units: SatuanMakanan[] = ["GRAM"];
    if (current.gramPerPorsi) units.push("PORSI");
    if (current.gramPerButir) units.push("BUTIR");
    if (current.gramPerSdm) units.push("SDM");
    return units;
  }, [current]);

  const effectiveSatuan: SatuanMakanan = availableUnits.includes(satuan)
    ? satuan
    : availableUnits[0];

  const konversi = current
    ? konversiKeGram({
        jumlah: Number(jumlah),
        satuan: effectiveSatuan,
        gramPerPorsi: current.gramPerPorsi,
        gramPerButir: current.gramPerButir,
        gramPerSdm: current.gramPerSdm,
      })
    : { gram: null };

  const nutrisi =
    current && konversi.gram !== null
      ? hitungNutrisiDariGram({
          gram: konversi.gram,
          kaloriPer100g: current.kaloriPer100g,
          proteinPer100g: current.proteinPer100g,
          karboPer100g: current.karboPer100g,
          lemakPer100g: current.lemakPer100g,
        })
      : null;

  async function handleAi() {
    if (aiQuery.trim().length < 3) {
      setAiMessage("Tulis dulu nama makanannya");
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
        const manual: FoodItem = {
          id: `manual-${Date.now()}`,
          ownerId: null,
          isCustom: false,
          nama: e.nama,
          kaloriPer100g: e.kaloriPer100g,
          proteinPer100g: e.proteinPer100g,
          karboPer100g: e.karboPer100g,
          lemakPer100g: e.lemakPer100g,
          gramPerPorsi: e.gramPerPorsi,
          gramPerButir: e.gramPerButir,
          gramPerSdm: e.gramPerSdm,
        };
        setManualFood(manual);
        setSelected(null);
        setJumlah("1");
        setSatuan(
          e.gramPerPorsi
            ? "PORSI"
            : e.gramPerButir
              ? "BUTIR"
              : e.gramPerSdm
                ? "SDM"
                : "GRAM"
        );
        setAiMessage(
          e.catatan
            ? `Estimasi Gemini: ${e.catatan}. Ent akan disimpan sebagai "${e.nama}" tanpa masuk pustaka.`
            : `Estimasi siap: "${e.nama}". Ent tidak masuk pustaka.`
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
    if (!current) {
      setError("Pilih makanan atau estimasi dulu");
      return;
    }
    if (konversi.gram === null || konversi.gram <= 0 || !nutrisi) {
      setError(konversi.gram === null ? "Konversi satuan tidak tersedia" : "Jumlah harus lebih dari 0");
      return;
    }
    setSaving(true);
    try {
      await onAdd({
        foodId: selected?.id ?? null,
        namaSnapshot: current.nama,
        jumlah: Number(jumlah),
        satuan: effectiveSatuan,
        jenisMakan,
        gramDihitung: konversi.gram,
        ...nutrisi,
        gramPerPorsi: current.gramPerPorsi,
        gramPerButir: current.gramPerButir,
        gramPerSdm: current.gramPerSdm,
        kaloriPer100g: current.kaloriPer100g,
        proteinPer100g: current.proteinPer100g,
        karboPer100g: current.karboPer100g,
        lemakPer100g: current.lemakPer100g,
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
      <div className="relative w-full sm:max-w-xl max-h-[92vh] overflow-y-auto bg-white rounded-t-2xl sm:rounded-none p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-900">Tambah Makanan</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-none hover:bg-slate-100"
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
          <div className="p-3 rounded-none bg-violet-50 border border-violet-200">
            <label className="block text-xs font-semibold text-violet-800 mb-1">
              <Sparkles className="w-3.5 h-3.5 inline mr-1" />
              Estimasi cepat dengan Gemini (opsional)
            </label>
            <div className="flex gap-2">
              <input
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
                placeholder="Contoh: nasi putih 1 porsi"
                className={inputCls}
              />
              <button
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

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Cari dari pustaka
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setManualFood(null);
                }}
                placeholder="Ketik nama makanan..."
                className={`${inputCls} pl-9`}
              />
            </div>
            <div className="mt-2 border border-slate-200 rounded-none max-h-44 overflow-y-auto divide-y divide-slate-100">
              {loadingFoods && (
                <div className="p-4 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Memuat...
                </div>
              )}
              {!loadingFoods && foods.length === 0 && (
                <p className="p-4 text-center text-sm text-slate-500">
                  Tidak ada makanan. Bisa tambah dari menu Pustaka Makanan.
                </p>
              )}
              {foods.map((food) => (
                <button
                  key={food.id}
                  onClick={() => {
                    setSelected(food);
                    setManualFood(null);
                    setSatuan(
                      food.gramPerPorsi
                        ? "PORSI"
                        : food.gramPerButir
                          ? "BUTIR"
                          : food.gramPerSdm
                            ? "SDM"
                            : "GRAM"
                    );
                    setJumlah("1");
                    setError("");
                  }}
                  className={`w-full text-left px-3 py-2.5 text-sm hover:bg-emerald-50 transition ${
                    selected?.id === food.id
                      ? "bg-emerald-50 text-emerald-700"
                      : "text-slate-700"
                  }`}
                >
                  <span className="font-medium">{food.nama}</span>
                  <span className="block text-xs text-slate-500">
                    {food.kaloriPer100g} kkal/100g • P {food.proteinPer100g}g
                    {food.gramPerPorsi ? ` • 1 porsi ≈ ${food.gramPerPorsi}g` : ""}
                    {food.gramPerButir ? ` • 1 butir ≈ ${food.gramPerButir}g` : ""}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {current && (
            <div className="p-4 rounded-none bg-emerald-50/70 border border-emerald-200 space-y-3">
              <p className="text-sm font-semibold text-emerald-800">
                {current.nama}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Jumlah
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={jumlah}
                    onChange={(e) => setJumlah(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Satuan
                  </label>
                  <select
                    value={effectiveSatuan}
                    onChange={(e) => setSatuan(e.target.value as SatuanMakanan)}
                    className={inputCls}
                  >
                    {availableUnits.map((u) => (
                      <option key={u} value={u}>
                        {SATUAN_LABEL[u]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Waktu Makan
                  </label>
                  <select
                    value={jenisMakan}
                    onChange={(e) =>
                      setJenisMakan(e.target.value as JenisMakan)
                    }
                    className={inputCls}
                  >
                    {(Object.keys(JENIS_MAKAN_LABEL) as JenisMakan[]).map(
                      (key) => (
                        <option key={key} value={key}>
                          {JENIS_MAKAN_LABEL[key]}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              {nutrisi ? (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                  <div className="bg-white rounded-none p-2 border border-emerald-100">
                    <p className="text-[11px] text-slate-500">Gram</p>
                    <p className="font-semibold text-sm text-slate-800">
                      {konversi.gram}
                    </p>
                  </div>
                  <div className="bg-white rounded-none p-2 border border-emerald-100">
                    <p className="text-[11px] text-slate-500">Kalori</p>
                    <p className="font-semibold text-sm text-emerald-700">
                      {nutrisi.kalori}
                    </p>
                  </div>
                  <div className="bg-white rounded-none p-2 border border-emerald-100">
                    <p className="text-[11px] text-slate-500">Protein</p>
                    <p className="font-semibold text-sm text-emerald-700">
                      {nutrisi.protein}g
                    </p>
                  </div>
                  <div className="bg-white rounded-none p-2 border border-emerald-100">
                    <p className="text-[11px] text-slate-500">Karbo</p>
                    <p className="font-semibold text-sm text-emerald-700">
                      {nutrisi.karbo}g
                    </p>
                  </div>
                  <div className="bg-white rounded-none p-2 border border-emerald-100">
                    <p className="text-[11px] text-slate-500">Lemak</p>
                    <p className="font-semibold text-sm text-emerald-700">
                      {nutrisi.lemak}g
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-red-600">
                  {konversi.error || "Isi jumlah dengan benar"}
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
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <Plus className="w-4 h-4" />
              Tambahkan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
