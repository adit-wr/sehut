# Sehut — Tracker Bulking / Cutting / Maintain

Aplikasi pribadi (multi-user) untuk memantau program **bulking**, **cutting**, atau **mempertahankan berat badan**. Dibangun dengan Next.js, Prisma, SQLite, dan bantuan estimasi nutrisi dari Gemini AI.

## Fitur

- Register & login (session cookie, password di-hash, data per user terpisah)
- Onboarding: tinggi badan (cm), berat badan (kg), umur, jenis kelamin, level aktivitas, tujuan (bulking/maintain/cutting)
- Target harian otomatis (TDEE Mifflin-St Jeor + surplus/defisit) — bisa diubah manual
- Log makanan harian manual (nama makanan + gram); kalori, protein, karbo, dan lemak dihitung otomatis dengan bantuan Gemini AI
- Toggle **gym** harian + catatan workout sederhana; input **berat badan saat gym**
- Riwayat timbangan (boleh lebih dari sekali seminggu) dan grafik BB
- Dashboard: grafik BB, grafik kalori harian (7/30 hari), ringkasan makro, progress mingguan, pengingat harian
- UI Bahasa Indonesia, grid Swiss (tipografi grotesk, aksen merah, sudut kotak), responsif, dengan tombol **dark / light mode** yang tersimpan di browser
- Estimasi gizi makanan dengan Gemini AI (input manual nama + gram di log harian)
- Panel admin tersembunyi di `/admin` (hanya role admin, tanpa tautan di UI) untuk melihat semua user beserta log makanan, tidur, olahraga, dan timbangan, dengan audit log
- Akun & keamanan: ganti password (mencabut sesi lain), keluar dari semua perangkat, unduh data (JSON), hapus akun
- Tombol dark / light mode dan desain Swiss dengan aksen merah
- Salin log kemarin untuk input cepat

## Setup lokal

```bash
npm install
cp .env.example .env
# isi DATABASE_URL (Postgres), AUTH_SECRET, GEMINI_API_KEY, GEMINI_MODEL di .env
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Buka http://localhost:3000

> Aplikasi memakai **Postgres** (bukan SQLite) karena deploy di Vercel/serverless tidak punya filesystem permanen. Anda bisa membuat Postgres gratis langsung dari dashboard Vercel: Storage → Marketplace → Neon.
> File `.env` tidak ikut ter-commit. Jangan pernah menaruh API key di kode sumber.

## Variabel environment

| Nama | Keterangan |
| --- | --- |
| `DATABASE_URL` | Connection string Postgres, mis. `postgresql://user:pass@host:5432/db?sslmode=require` |
| `AUTH_SECRET` |String acak panjang untuk tanda tangan session (min. 16 karakter) |
| `GEMINI_API_KEY` | API key Google Gemini (server-side only) |
| `GEMINI_MODEL` | Model yang dipakai, mis. `gemini-3.5-flash-lite` |
| `ADMIN_USERNAME` | Username admin tersembunyi (akses `/admin`) |
| `ADMIN_PASSWORD` | Password admin; hanya disimpan di environment, tidak di kode |

## Catatan nutrisi

- Nilai gizi makanan disimpan per 100 g.
- Konversi satuan: `1 porsi`, `1 butir`, atau `1 sdm` = gram yang didefinisikan pada master makanan.
- Saat entri dibuat, nilai nutrisi disimpan sebagai snapshot sehingga riwayat tetap akurat walaupun master makanan diubah.
- Estimasi Gemini tidak langsung dipakai sebagai master makanan — user melihat dan mengonfirmasi hasilnya dulu.

## Pengembangan

```bash
npm run lint
npm run typecheck
npm test
npm run build
```
