"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Dumbbell, Loader2 } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"LOGIN" | "RECOVER">("LOGIN");
  const [recUsername, setRecUsername] = useState("");
  const [recCode, setRecCode] = useState("");
  const [recPassword, setRecPassword] = useState("");
  const [recInfo, setRecInfo] = useState("");
  const [recLoading, setRecLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal masuk");
        setLoading(false);
        return;
      }
      if (data.user?.role === "ADMIN") {
        router.push("/admin");
      } else if (data.user?.hasProfile) {
        router.push("/dashboard");
      } else {
        router.push("/onboarding");
      }
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan");
      setLoading(false);
    }
  }

  async function handleRecover(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setRecInfo("");
    setRecLoading(true);
    try {
      const res = await fetch("/api/auth/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: recUsername,
          code: recCode,
          newPassword: recPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memulihkan akun");
        setRecLoading(false);
        return;
      }
      setRecInfo("Password berhasil diubah. Silakan masuk dengan password baru.");
      setRecCode("");
      setRecPassword("");
      setMode("LOGIN");
      setLoading(false);
    } catch {
      setError("Terjadi kesalahan jaringan");
    } finally {
      setRecLoading(false);
    }
  }

  const inputCls =
    "w-full px-3.5 py-2.5 rounded-none border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm";

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 relative">
      <div className="absolute top-4 right-4">
        <ThemeToggle compact />
      </div>
      <div className="w-full max-w-md bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-none bg-emerald-600 text-white flex items-center justify-center">
            <Dumbbell className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Masuk ke Sehut</h1>
            <p className="text-sm text-slate-500">
              Pantau kalori, makro & progres olahraga
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-none bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}
        {recInfo && (
          <div className="mb-4 p-3 rounded-none bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
            {recInfo}
          </div>
        )}

        {mode === "RECOVER" ? (
          <form onSubmit={handleRecover} className="space-y-4">
            <p className="text-sm text-slate-600">
              Masukkan kode pemulihan yang Anda simpan saat mendaftar, lalu buat
              password baru.
            </p>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Username
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={recUsername}
                onChange={(e) => setRecUsername(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Kode Pemulihan
              </label>
              <input
                type="text"
                required
                value={recCode}
                onChange={(e) => setRecCode(e.target.value)}
                placeholder="XXXX-XXXX-XXXX"
                className={`${inputCls} font-mono uppercase tracking-wider`}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Password Baru
              </label>
              <input
                type="password"
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                value={recPassword}
                onChange={(e) => setRecPassword(e.target.value)}
                className={inputCls}
              />
            </div>
            <button
              type="submit"
              disabled={recLoading}
              className="w-full py-2.5 px-4 rounded-none bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
            >
              {recLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              Pulihkan Akun
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("LOGIN");
                setError("");
              }}
              className="w-full text-sm text-slate-500 hover:text-slate-800"
            >
              Kembali ke login
            </button>
          </form>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Username
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              maxLength={20}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="3–20 huruf kecil, angka, _"
              className="w-full px-3.5 py-2.5 rounded-none border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              maxLength={72}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
              className="w-full px-3.5 py-2.5 rounded-none border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-none bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("RECOVER");
              setError("");
              setRecInfo("");
            }}
            className="w-full text-xs text-slate-500 hover:text-emerald-700 underline"
          >
            Lupa password? Gunakan kode pemulihan
          </button>
        </form>
        )}

        <p className="mt-6 text-center text-sm text-slate-600">
          Belum punya akun?{" "}
          <Link
            href="/register"
            className="text-emerald-700 font-semibold hover:underline"
          >
            Daftar sekarang
          </Link>
        </p>
        <p className="mt-3 text-center text-[11px] text-slate-400">
          Estimasi gizi bersifat perkiraan, bukan nasihat medis.{" "}
          <Link href="/privasi" className="underline hover:text-slate-600">
            Kebijakan Privasi
          </Link>
        </p>
      </div>
    </div>
  );
}
