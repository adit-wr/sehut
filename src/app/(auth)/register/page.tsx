"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Copy, Download, Loader2, ShieldAlert } from "lucide-react";
import { Logo } from "@/components/Logo";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LogoutOnMount } from "@/components/LogoutOnMount";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== password2) {
      setError("Konfirmasi password tidak sama");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mendaftar");
        setLoading(false);
        return;
      }
      if (Array.isArray(data.recoveryCodes) && data.recoveryCodes.length) {
        setRecoveryCodes(data.recoveryCodes);
        setLoading(false);
        return;
      }
      router.replace("/onboarding");
    } catch {
      setError("Terjadi kesalahan jaringan");
      setLoading(false);
    }
  }

  if (recoveryCodes) {
    const teks = recoveryCodes.join("\n");
    function unduh() {
      const blob = new Blob(
        [
          `Sehut - Kode Pemulihan Akun @${username}\n` +
            `Simpan di tempat aman. Setiap kode hanya bisa dipakai sekali.\n\n` +
            teks +
            "\n",
        ],
        { type: "text/plain;charset=utf-8" }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sehut-kode-pemulihan-${username}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    }
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 relative">
        <div className="absolute top-4 right-4">
          <ThemeToggle compact />
        </div>
        <div className="w-full max-w-md bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-11 h-11 rounded-none bg-emerald-600 text-white flex items-center justify-center">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black uppercase tracking-tight text-slate-900">Simpan Kode Pemulihan</h1>
              <p className="text-sm text-slate-500">Hanya ditampilkan sekali</p>
            </div>
          </div>

          <p className="text-sm text-slate-600 mb-3">
            Karena tidak ada email, kode ini satu-satunya cara memulihkan akun
            jika password lupa. Setiap kode hanya bisa dipakai sekali.
          </p>

          <div className="grid grid-cols-2 gap-2 p-3 border border-slate-300 bg-slate-50 font-mono text-xs sm:text-sm">
            {recoveryCodes.map((c) => (
              <span key={c} className="tracking-wider text-slate-800">
                {c}
              </span>
            ))}
          </div>

          <div className="flex gap-2 mt-3">
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(teks);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                } catch {
                  // clipboard bisa diblokir browser
                }
              }}
              className="flex-1 px-3 py-2 border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? "Tersalin" : "Salin"}
            </button>
            <button
              onClick={unduh}
              className="flex-1 px-3 py-2 border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" /> Unduh
            </button>
          </div>

          <button
            onClick={() => {
              router.replace("/onboarding");
            }}
            className="w-full mt-4 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2"
          >
            Saya sudah menyimpan, lanjut
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 relative">
      <LogoutOnMount />
      <div className="absolute top-4 right-4">
        <ThemeToggle compact />
      </div>
      <div className="w-full max-w-md bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <Logo size="lg" />
          <div>
            <h1 className="text-xl font-black uppercase tracking-tight text-slate-900">Daftar Akun Baru</h1>
            <p className="text-sm text-slate-500">
              Mulai tracking program bulking, cutting, atau maintain
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-none bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nama Lengkap
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Masukkan Nama Lengkap"
              className="w-full px-3.5 py-2.5 rounded-none border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Username
            </label>
            <input
              type="text"
              required
              pattern="[a-z0-9_]{3,20}"
              minLength={3}
              maxLength={20}
              autoComplete="username"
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
            <PasswordInput
              value={password}
              onChange={setPassword}
              minLength={8}
              autoComplete="new-password"
              placeholder="Minimal 8 karakter"
              className="w-full px-3.5 py-2.5 rounded-none border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Konfirmasi Password
            </label>
            <PasswordInput
              value={password2}
              onChange={setPassword2}
              minLength={8}
              autoComplete="new-password"
              placeholder="Ulangi password"
              className="w-full px-3.5 py-2.5 rounded-none border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-none bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Daftar & Lanjut
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Sudah punya akun?{" "}
          <Link
            href="/login"
            className="text-emerald-700 font-semibold hover:underline"
          >
            Masuk di sini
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
