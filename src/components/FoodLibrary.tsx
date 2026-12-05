"use client";

import { useMemo, useState } from "react";
import { Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { FoodForm, type FoodPayload } from "./FoodForm";

export interface FoodItem extends FoodPayload {
  id: string;
  ownerId: string | null;
  isCustom: boolean;
}

export function FoodLibrary({ initialFoods }: { initialFoods: FoodItem[] }) {
  const [foods, setFoods] = useState(initialFoods);
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<FoodItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return foods;
    return foods.filter((f) => f.nama.toLowerCase().includes(q));
  }, [foods, query]);

  async function refresh() {
    const res = await fetch("/api/foods");
    const data = await res.json();
    if (res.ok) setFoods(data.foods);
  }

  async function handleSave(payload: FoodPayload) {
    setError("");
    if (editing) {
      const res = await fetch(`/api/foods/${editing.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengubah makanan");
      setFoods((prev) => prev.map((f) => (f.id === editing.id ? data.food : f)));
      setEditing(null);
    } else {
      const res = await fetch("/api/foods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menambah makanan");
      setFoods((prev) =>
        [...prev, data.food].sort((a, b) => a.nama.localeCompare(b.nama))
      );
      setShowForm(false);
    }
  }

  async function handleDelete(food: FoodItem) {
    if (!confirm(`Hapus "${food.nama}" dari pustaka Anda?`)) return;
    setBusyId(food.id);
    setError("");
    try {
      const res = await fetch(`/api/foods/${food.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus");
      setFoods((prev) => prev.filter((f) => f.id !== food.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari makanan..."
            className="w-full pl-9 pr-3 py-2.5 rounded-none border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-none bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Tambah Makanan
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-none bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {(showForm || editing) && (
        <div className="bg-white rounded-none border border-emerald-200 p-5 sm:p-6">
          <h2 className="font-semibold text-slate-900 mb-4">
            {editing ? `Ubah: ${editing.nama}` : "Makanan Baru"}
          </h2>
          <FoodForm
            initial={editing ?? undefined}
            onSubmit={handleSave}
            onCancel={() => {
              setShowForm(false);
              setEditing(null);
            }}
          />
        </div>
      )}

      <div className="bg-white rounded-none border border-slate-200 overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900 text-sm">
            Daftar Makanan ({filtered.length})
          </h2>
          <span className="text-xs text-slate-500">
            Nilai per 100 g • klik ikon pensil pada makanan custom
          </span>
        </div>
        <div className="divide-y divide-slate-100 max-h-[70vh] overflow-y-auto">
          {filtered.length === 0 && (
            <p className="p-6 text-center text-sm text-slate-500">
              Tidak ada makanan yang cocok.
            </p>
          )}
          {filtered.map((food) => (
            <div
              key={food.id}
              className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50"
            >
              <div className="min-w-0">
                <p className="font-medium text-sm text-slate-800 truncate">
                  {food.nama}
                </p>
                <p className="text-xs text-slate-500">
                  {food.kaloriPer100g} kkal • P {food.proteinPer100g}g • K{" "}
                  {food.karboPer100g}g • L {food.lemakPer100g}g
                  {food.gramPerPorsi
                    ? ` • 1 porsi ≈ ${food.gramPerPorsi}g`
                    : ""}
                  {food.gramPerButir
                    ? ` • 1 butir ≈ ${food.gramPerButir}g`
                    : ""}
                  {food.gramPerSdm ? ` • 1 sdm ≈ ${food.gramPerSdm}g` : ""}
                </p>
              </div>
              {food.isCustom && food.ownerId && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => {
                      setEditing(food);
                      setShowForm(false);
                    }}
                    className="p-2 rounded-none text-slate-500 hover:bg-emerald-50 hover:text-emerald-600"
                    aria-label="Ubah"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(food)}
                    disabled={busyId === food.id}
                    className="p-2 rounded-none text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    aria-label="Hapus"
                  >
                    {busyId === food.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <button
        onClick={refresh}
        className="text-xs text-emerald-600 hover:underline"
      >
        Segarkan daftar
      </button>
    </div>
  );
}
