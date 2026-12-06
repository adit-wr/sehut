"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut, ShieldOff, ShieldCheck, Trash2 } from "lucide-react";
import { konfirmasi, konfirmasiHapusUser } from "@/lib/alert";

export function AdminUserActions({
  userId,
  username,
  role,
}: {
  userId: string;
  username: string;
  role: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<"" | "role" | "logout" | "delete">("");
  const [error, setError] = useState("");
  const isAdmin = role === "ADMIN";

  async function handleToggleRole() {
    setError("");
    const lanjut = await konfirmasi(
      isAdmin
        ? `Role admin akan dicabut dari @${username}.`
        : `@${username} akan mendapat akses /admin.`,
      isAdmin ? "Cabut admin?" : "Jadikan admin?"
    );
    if (!lanjut) return;
    setLoading("role");
    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: isAdmin ? "USER" : "ADMIN" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengubah role");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengubah role");
    } finally {
      setLoading("");
    }
  }

  async function handleHapus() {
    setError("");
    if (!(await konfirmasiHapusUser(username))) return;
    setLoading("delete");
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus pengguna");
      router.replace("/superadmin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus pengguna");
    } finally {
      setLoading("");
    }
  }

  async function handleForceLogout() {
    setError("");
    if (!(await konfirmasi(`@${username} akan dikeluarkan dari semua perangkat.`, "Paksa logout?"))) return;
    setLoading("logout");
    try {
      const res = await fetch(`/api/admin/users/${userId}/logout`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memaksa logout");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memaksa logout");
    } finally {
      setLoading("");
    }
  }

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button
        onClick={handleForceLogout}
        disabled={loading === "logout"}
        className="inline-flex items-center gap-2 px-3 py-2 border border-slate-300 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-600 hover:border-red-600 hover:text-red-600 disabled:opacity-60"
      >
        {loading === "logout" ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <LogOut className="w-3.5 h-3.5" />
        )}
        Paksa Logout
      </button>
      <button
        onClick={handleHapus}
        disabled={loading === "delete"}
        className="inline-flex items-center gap-2 px-3 py-2 border border-red-300 text-[11px] font-bold uppercase tracking-[0.12em] text-red-600 hover:bg-red-600 hover:text-white disabled:opacity-60"
      >
        {loading === "delete" ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Trash2 className="w-3.5 h-3.5" />
        )}
        Hapus User
      </button>
      <button
        onClick={handleToggleRole}
        disabled={loading === "role"}
        className={`inline-flex items-center gap-2 px-3 py-2 border text-[11px] font-bold uppercase tracking-[0.12em] disabled:opacity-60 ${
          isAdmin
            ? "border-slate-300 text-slate-600 hover:border-red-600 hover:text-red-600"
            : "border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white"
        }`}
      >
        {loading === "role" ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : isAdmin ? (
          <ShieldOff className="w-3.5 h-3.5" />
        ) : (
          <ShieldCheck className="w-3.5 h-3.5" />
        )}
        {isAdmin ? "Cabut Admin" : "Jadikan Admin"}
      </button>
      {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
    </div>
  );
}
