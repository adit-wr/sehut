import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";

const MANFAAT = [
  {
    no: "01",
    judul: "Input makanan alami",
    isi: "Tulis makanannya seperti biasa, misalnya “nasi 750 gram, 2 butir telur, 1 Indomie”. AI menghitung total kalori, protein, karbo, dan lemaknya.",
  },
  {
    no: "02",
    judul: "Semua aktivitas satu log",
    isi: "Gym, lari, badminton, voli, olahraga lain, tidur malam maupun siang, dan timbang berat badan pada satu tempat.",
  },
  {
    no: "03",
    judul: "Progres fleksibel",
    isi: "Lihat 7 hari, 30 hari, atau satu bulan penuh, lengkap dengan rekap mingguan Senin–Minggu dan penanda tanggal yang belum diisi.",
  },
];

const LANGKAH = [
  {
    no: "01",
    judul: "Buat profil",
    isi: "Isi tinggi badan, berat badan, tanggal lahir, level aktivitas, tujuan (bulking, cutting, maintain), dan surplus/defisit kalori.",
  },
  {
    no: "02",
    judul: "Catat harian",
    isi: "Tambah makanan dengan estimasi AI, catat olahraga, jadwal tidur, dan berat badan kapan saja.",
  },
  {
    no: "03",
    judul: "Evaluasi progres",
    isi: "Buka dashboard untuk melihat grafik kalori, berat badan, tidur, olahraga, dan ringkasan mingguan.",
  },
];

const FITUR = [
  "Estimasi gizi otomatis dengan Gemini AI",
  "Target kalori dari profil dan surplus/defisit manual",
  "Mendukung bulking, cutting, dan maintenance",
  "Log semua jenis olahraga termasuk Gym",
  "Monitoring tidur malam dan tidur siang",
  "Monitoring 7 hari, 30 hari, dan per bulan",
  "Reminder kalori sesuai tujuan program",
  "Kode pemulihan akun sekali pakai",
  "Export dan hapus data pribadi",
];

const FAQ = [
  {
    q: "Apakah makanan harus ditimbang dalam gram?",
    a: "Tidak selalu. Jumlah bisa ditulis dalam deskripsi, misalnya “2 butir telur” atau “1 bungkus Indomie”.",
  },
  {
    q: "Apakah timbang berat badan harus di gym?",
    a: "Tidak. Berat badan bisa diisi kapan saja dari Log Harian.",
  },
  {
    q: "Apakah hasil AI selalu akurat?",
    a: "Hasilnya perkiraan dan bisa diperiksa serta diubah manual. Bukan nasihat medis.",
  },
  {
    q: "Bagaimana jika lupa password?",
    a: "Gunakan salah satu kode pemulihan yang tampil saat pendaftaran. Karena tidak memakai email, tidak ada reset lewat email.",
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header publik */}
      <header className="sticky top-0 z-30 bg-white border-b-2 border-slate-900 dark:border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2">
            <span className="w-8 h-8 bg-emerald-600 text-white flex items-center justify-center font-black">
              S
            </span>
            <span className="font-black text-lg uppercase tracking-tighter text-slate-900">
              Sehut
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
            <a href="#fitur" className="hover:text-slate-900">
              Fitur
            </a>
            <a href="#cara-kerja" className="hover:text-slate-900">
              Cara Kerja
            </a>
            <a href="#faq" className="hover:text-slate-900">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <Link
              href="/login"
              className="hidden sm:inline-flex px-3 py-2 border border-slate-300 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-600 hover:border-slate-900 hover:text-slate-900"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold uppercase tracking-[0.12em]"
            >
              Buat Akun
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="border-b-2 border-slate-900 dark:border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16 grid lg:grid-cols-[1.1fr_1fr] gap-10 items-center">
          <div>
            <p className="inline-block px-2 py-1 bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-[0.18em] mb-5">
              Tracker bulking · cutting · maintenance
            </p>
            <h1 className="text-4xl sm:text-6xl font-black uppercase leading-[0.92] tracking-tighter text-slate-900">
              Program targetmu,
              <br />
              <span className="text-emerald-600">terukur</span> setiap hari.
            </h1>
            <p className="mt-5 text-slate-600 max-w-xl leading-relaxed">
              Tulis makanan yang kamu makan — AI menghitung kalori dan
              makronya. Pantau berat badan, tidur, olahraga, dan progres
              mingguan dalam satu dashboard.
            </p>
            <div className="mt-7 flex flex-wrap gap-2">
              <Link
                href="/register"
                className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold uppercase tracking-[0.1em]"
              >
                Buat Akun
              </Link>
              <a
                href="#cara-kerja"
                className="px-5 py-3 border-2 border-slate-900 dark:border-slate-200 text-sm font-bold uppercase tracking-[0.1em] text-slate-900 hover:bg-slate-100"
              >
                Lihat Cara Kerja
              </a>
            </div>
            <p className="mt-4 text-[11px] uppercase tracking-[0.12em] text-slate-400">
              Cukup username dan password · tanpa email
            </p>
          </div>

          {/* Mockup dashboard */}
          <div className="border-2 border-slate-900 dark:border-slate-200 bg-slate-50 p-3 sm:p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                Dashboard · contoh
              </span>
              <span className="w-2 h-2 bg-emerald-600" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { l: "Kalori", v: "1.840", s: "/ 2.200 kkal" },
                { l: "Protein", v: "96", s: "/ 130 g" },
                { l: "Tidur", v: "6j 30m", s: "malam + siang" },
                { l: "Olahraga", v: "75", s: "menit" },
              ].map((x) => (
                <div key={x.l} className="bg-white border border-slate-200 p-2.5">
                  <p className="text-[9px] uppercase tracking-[0.14em] text-slate-400">
                    {x.l}
                  </p>
                  <p className="text-lg font-black text-slate-900 leading-tight">
                    {x.v}
                  </p>
                  <p className="text-[10px] text-slate-500">{x.s}</p>
                </div>
              ))}
            </div>

            {/* grafik batang kalori */}
            <div className="mt-2 bg-white border border-slate-200 p-3">
              <p className="text-[9px] uppercase tracking-[0.14em] text-slate-400 mb-2">
                Kalori 7 hari
              </p>
              <div className="flex items-end gap-1.5 h-24">
                {[55, 72, 40, 88, 63, 95, 70].map((h, i) => (
                  <div key={i} className="flex-1 flex flex-col justify-end h-full">
                    <div
                      className="bg-emerald-600 w-full"
                      style={{ height: `${h}%` }}
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-between mt-1 text-[8px] text-slate-400">
                <span>Sen</span>
                <span>Sel</span>
                <span>Rab</span>
                <span>Kam</span>
                <span>Jum</span>
                <span>Sab</span>
                <span>Min</span>
              </div>
            </div>

            {/* baris berat badan */}
            <div className="mt-2 bg-white border border-slate-200 p-3 flex items-center justify-between">
              <div>
                <p className="text-[9px] uppercase tracking-[0.14em] text-slate-400">
                  Berat badan terbaru
                </p>
                <p className="text-lg font-black text-slate-900">65,4 kg</p>
              </div>
              <div className="flex items-end gap-1 h-10">
                {[30, 45, 40, 60, 55, 75, 70].map((h, i) => (
                  <div
                    key={i}
                    className="w-1.5 bg-slate-300"
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Manfaat */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="grid md:grid-cols-3 gap-4">
          {MANFAAT.map((m) => (
            <div
              key={m.no}
              className="bg-white border-2 border-slate-900 dark:border-slate-200 p-5"
            >
              <p className="text-[11px] font-black text-emerald-600 mb-3">
                {m.no}
              </p>
              <h2 className="text-base font-black uppercase tracking-tight text-slate-900 mb-2">
                {m.judul}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">{m.isi}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Cara kerja */}
      <section
        id="cara-kerja"
        className="border-y-2 border-slate-900 dark:border-slate-200 bg-white"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tighter text-slate-900 mb-8">
            Cara Kerja
          </h2>
          <div className="grid md:grid-cols-3 gap-0 border-t border-slate-200">
            {LANGKAH.map((l) => (
              <div
                key={l.no}
                className="border-b md:border-b-0 md:border-r border-slate-200 last:border-r-0 py-6 md:px-6 md:first:pl-0"
              >
                <p className="text-3xl font-black text-emerald-600 mb-3">
                  {l.no}
                </p>
                <h3 className="text-sm font-black uppercase tracking-[0.08em] text-slate-900 mb-2">
                  {l.judul}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{l.isi}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Fitur */}
      <section id="fitur" className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-8">
          <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tighter text-slate-900">
            Fitur Utama
          </h2>
          <p className="text-[11px] uppercase tracking-[0.14em] text-slate-400">
            Semua dalam satu aplikasi
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-slate-200">
          {FITUR.map((f, i) => (
            <div
              key={f}
              className="border-b border-r border-slate-200 bg-white p-4 flex items-start gap-3"
            >
              <span className="text-[10px] font-black text-emerald-600 mt-0.5">
                {String(i + 1).padStart(2, "0")}
              </span>
              <p className="text-sm font-medium text-slate-700">{f}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section
        id="faq"
        className="border-t-2 border-slate-900 dark:border-slate-200 bg-white"
      >
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tighter text-slate-900 mb-6">
            Pertanyaan Umum
          </h2>
          <div className="border-t border-slate-200">
            {FAQ.map((f) => (
              <details key={f.q} className="group border-b border-slate-200">
                <summary className="cursor-pointer list-none py-4 flex items-center justify-between gap-3 text-sm font-bold text-slate-900">
                  {f.q}
                  <span className="text-emerald-600 text-lg leading-none group-open:rotate-45 transition-transform">
                    +
                  </span>
                </summary>
                <p className="pb-4 text-sm text-slate-600 leading-relaxed">
                  {f.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA penutup */}
      <section className="bg-emerald-600 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-tighter leading-[0.95] max-w-xl">
            Mulai pantau progresmu hari ini.
          </h2>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/register"
              className="px-5 py-3 bg-white text-emerald-700 text-sm font-bold uppercase tracking-[0.1em] hover:bg-slate-100"
            >
              Buat Akun
            </Link>
            <Link
              href="/login"
              className="px-5 py-3 border-2 border-white text-white text-sm font-bold uppercase tracking-[0.1em] hover:bg-white/10"
            >
              Sudah punya akun? Masuk
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t-2 border-slate-900 dark:border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <p className="font-black uppercase tracking-tighter text-slate-900">
              Sehut
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Estimasi gizi bersifat perkiraan, bukan nasihat medis.
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
            <Link href="/login" className="hover:text-slate-900">
              Masuk
            </Link>
            <Link href="/register" className="hover:text-slate-900">
              Daftar
            </Link>
            <Link href="/privasi" className="hover:text-slate-900">
              Privasi
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
