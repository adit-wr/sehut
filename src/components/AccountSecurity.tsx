"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, KeyRound, Loader2, LogOut, Trash2 } from "lucide-react";

export function AccountSecurity({ username }: { username: string }) {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [pesan, setPesan] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState<"" | "password" | "logout" | "delete">("");

  const inputCls =
    "w-full px-3 py-2 rounded-none border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm bg-white";
  const labelCls =
    "block text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 mb-1.5";

  function reset() {
    setPesan("");
    setError("");
  }

  async function handlePassword(e: React.FormEvent) {
    e.preventDefault();
    reset();
    setLoading("password");
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengganti password");
      setPesan(
        "Password diganti. Sesi lain di perangkat lain sudah otomatis keluar."
      );
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengganti password");
    } finally {
      setLoading("");
    }
  }

  async function handleLogoutAll() {
    reset();
    if (!confirm("Keluar dari semua perangkat?")) return;
    setLoading("logout");
    try {
      const res = await fetch("/api/account/logout-all", { method: "POST" });
      if (!res.ok) throw new Error("Gagal keluar dari semua perangkat");
      router.push("/login");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal");
    } finally {
      setLoading("");
    }
  }

  async function handleDelete() {
    reset();
    if (
      !confirm(
        `Hapus akun @${username} beserta SEMUA data (log, tidur, olahraga, timbangan, profil)? Tindakan ini permanen.`
      )
    )
      return;
    setLoading("delete");
    try {
      const res = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menghapus akun");
      router.push("/register");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus akun");
    } finally {
      setLoading("");
    }
  }

  return (
    <div className="space-y-5">
      {pesan && (
        <div className="p-3 rounded-none bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
          {pesan}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-none bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <section className="bg-white rounded-none border border-slate-200 p-5 sm:p-6">
        <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-900 mb-4 pb-3 border-b border-slate-200 flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-emerald-600" /> Keamanan Akun
        </h2>
        <form onSubmit={handlePassword} className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Password Saat Ini</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Password Baru (min. 8)</label>
            <input
              type="password"
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2 flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={loading === "password"}
              className="px-4 py-2 rounded-none bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-2"
            >
              {loading === "password" && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
              Ganti Password
            </button>
            <button
              type="button"
              onClick={handleLogoutAll}
              disabled={loading === "logout"}
              className="px-4 py-2 rounded-none border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 disabled:opacity-60"
            >
              {loading === "logout" ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogOut className="w-4 h-4" />
              )}
              Keluar dari Semua Perangkat
            </button>
          </div>
        </form>
        <p className="text-xs text-slate-500 mt-3">
          Tanpa email, password tidak bisa dipulihkan. Simpan password dengan
          aman.
        </p>
      </section>

      <section className="bg-white rounded-none border border-slate-200 p-5 sm:p-6">
        <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-900 mb-4 pb-3 border-b border-slate-200 flex items-center gap-2">
          <Download className="w-4 h-4 text-emerald-600" /> Data Saya
        </h2>
        <a
          href="/api/account/export"
          className="inline-flex px-4 py-2 rounded-none border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 items-center gap-2"
        >
          <Download className="w-4 h-4" /> Unduh Semua Data (JSON)
        </a>
      </section>

      <section className="bg-white rounded-none border-2 border-red-200 p-5 sm:p-6">
        <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-red-700 mb-4 pb-3 border-b border-red-200 flex items-center gap-2">
          <Trash2 className="w-4 h-4" /> Hapus Akun
        </h2>
        <p className="text-xs text-slate-500 mb-3">
          Semua data akan dihapus permanen dan tidak bisa dikembalikan.
        </p>
        <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-end">
          <div className="flex-1">
            <label className={labelCls}>Konfirmasi Password</label>
            <input
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              className={inputCls}
            />
          </div>
          <button
            onClick={handleDelete}
            disabled={loading === "delete" || !deletePassword}
            className="px-4 py-2 rounded-none bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            {loading === "delete" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4" />
            )}
            Hapus Akun
          </button>
        </div>
      </section>
    </div>
  );
}
