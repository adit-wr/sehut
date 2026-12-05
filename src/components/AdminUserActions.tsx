"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldOff, ShieldCheck } from "lucide-react";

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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const isAdmin = role === "ADMIN";

  async function handleToggleRole() {
    setError("");
    if (
      !confirm(
        isAdmin
          ? `Cabut role admin dari @${username}?`
          : `Jadikan @${username} admin? (akses /admin)`
      )
    )
      return;
    setLoading(true);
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
      setLoading(false);
    }
  }

  return (
    <div className="mt-3">
      <button
        onClick={handleToggleRole}
        disabled={loading}
        className={`inline-flex items-center gap-2 px-3 py-2 border text-[11px] font-bold uppercase tracking-[0.12em] disabled:opacity-60 ${
          isAdmin
            ? "border-slate-300 text-slate-600 hover:border-red-600 hover:text-red-600"
            : "border-emerald-600 text-emerald-700 hover:bg-emerald-600 hover:text-white"
        }`}
      >
        {loading ? (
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
