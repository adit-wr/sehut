import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";

export const metadata = { title: "Kebijakan Privasi · Sehut" };

const SECTIONS: { judul: string; isi: string[] }[] = [
  {
    judul: "Data yang Kami Simpan",
    isi: [
      "Data akun: username, nama lengkap, dan password (disimpan sebagai hash bcrypt, bukan teks asli).",
      "Data kesehatan yang Anda masukkan sendiri: tinggi/berat badan, tanggal lahir, profil target, log makanan, jadwal tidur, olahraga, dan timbangan berat badan.",
      "Data teknis terbatas: catatan pembatasan percobaan login (IP di-hash, bukan disimpan mentah) dan waktu pembuatan data.",
    ],
  },
  {
    judul: "Penggunaan Data",
    isi: [
      "Data hanya dipakai untuk menampilkan dashboard, grafik, dan menghitung target Anda.",
      "Deskripsi makanan yang Anda ketik dikirim ke layanan Google Gemini untuk menghitung kalori & makro. Jangan masukkan data pribadi sensitif ke kolom makanan.",
      "Kami tidak menjual data Anda dan tidak menampilkannya ke pengguna lain.",
    ],
  },
  {
    judul: "Akses Admin",
    isi: [
      "Admin aplikasi dapat melihat data pengguna untuk keperluan operasional dan dukungan. Setiap akses ke detail pengguna dicatat di audit log.",
    ],
  },
  {
    judul: "Hak Anda",
    isi: [
      "Anda dapat mengunduh semua data Anda (JSON) melalui halaman Akun & Keamanan.",
      "Anda dapat menghapus akun beserta seluruh datanya kapan saja. Penghapusan bersifat permanen.",
      "Karena tidak memakai email, password tidak dapat dipulihkan. Simpan password dengan aman.",
    ],
  },
  {
    judul: "Bukan Nasihat Medis",
    isi: [
      "Perhitungan kalori, makro, dan estimasi AI bersifat perkiraan dan bukan nasihat medis. Konsultasikan dengan dokter atau ahli gizi untuk keputusan kesehatan.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b-2 border-slate-900 dark:border-slate-200">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="font-black uppercase tracking-tight text-slate-900">
            Sehut
          </Link>
          <ThemeToggle compact />
        </div>
      </header>
      <main className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight text-slate-900">
            Kebijakan Privasi
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Terakhir diperbarui: 6 Desember 2026
          </p>
        </div>

        {SECTIONS.map((s, i) => (
          <section key={s.judul} className="bg-white border border-slate-200 p-5">
            <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-900 mb-3">
              {String(i + 1).padStart(2, "0")} · {s.judul}
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600">
              {s.isi.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </section>
        ))}

        <div className="p-4 border-2 border-emerald-200 bg-emerald-50 text-sm text-emerald-800">
          Dengan menggunakan Sehut, Anda menyetujui penyimpanan data yang
          dijelaskan di halaman ini.
        </div>

        <Link
          href="/login"
          className="inline-block text-sm font-semibold text-emerald-700 hover:underline"
        >
          ← Kembali ke login
        </Link>
      </main>
    </div>
  );
}
