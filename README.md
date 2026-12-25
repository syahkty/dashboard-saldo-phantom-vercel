# Dashboard Saldo Phantom (versi Vercel)

Dashboard pencatatan saldo USDT BEP20 (BNB Smart Chain) untuk akun-akun
Phantom, dikelompokkan per pemilik, lengkap dengan nilai rupiah (kurs
Indodax), riwayat pengecekan, login admin, dan menu kelola akun.

- **Halaman dashboard (`/`)** bisa dibuka siapa pun yang punya tautannya,
  tanpa login. Saldo dibaca langsung dari blockchain saat tombol
  **"Cek saldo sekarang"** ditekan (manual, tidak ada cek otomatis).
- **Halaman admin (`/admin`)** hanya bisa dibuka setelah login dengan kata
  sandi admin. Di sana kamu bisa tambah, ubah, dan hapus akun.
- Dashboard ini hanya membaca alamat publik. Ia **tidak bisa** mengirim
  atau memindahkan dana, dan tidak pernah membutuhkan recovery phrase,
  private key, PIN, atau kata sandi wallet. Jangan pernah memasukkan
  data rahasia itu ke mana pun.

## Yang perlu disiapkan

1. Akun [Supabase](https://supabase.com) (gratis) — untuk menyimpan daftar
   akun dan riwayat pengecekan.
2. Akun [Vercel](https://vercel.com) (gratis) — untuk menjalankan dashboard.

## Langkah 1 — Buat proyek Supabase

1. Masuk ke [supabase.com](https://supabase.com), klik **New project**.
2. Beri nama, misalnya `dashboard-saldo-phantom`, buat kata sandi database
   (simpan baik-baik), pilih region terdekat (misalnya Singapore), lalu
   klik **Create new project** dan tunggu sampai selesai.
3. Di menu kiri, buka **SQL Editor**, klik **New query**.
4. Salin seluruh isi file `supabase/schema.sql` dari proyek ini, tempel ke
   editor, lalu klik **Run**. Ini membuat tabel `accounts` dan `checks`
   sekaligus mengisi 8 akun tercatat sebagai data awal.
5. Buka **Project Settings → API**. Catat dua nilai ini:
   - **Project URL** → nanti menjadi `SUPABASE_URL`
   - **service_role key** (di bagian Project API keys) → nanti menjadi
     `SUPABASE_SERVICE_ROLE_KEY`

   > ⚠️ **Penting:** service role key adalah kunci penuh ke database.
   > Kunci ini hanya boleh disimpan di Environment Variables Vercel
   > (sisi server). Jangan pernah menaruhnya di kode, membagikannya ke
   > siapa pun, atau mengirimnya lewat chat.

## Langkah 2 — Deploy ke Vercel

Pilih salah satu cara:

### Cara A — Impor dari GitHub (paling mudah untuk update)

1. Buat repositori GitHub baru, lalu unggah isi folder proyek ini
   (tanpa folder `node_modules` dan `.next`).
2. Masuk ke [vercel.com](https://vercel.com), klik **Add New → Project**,
   lalu **Import** repositori tadi.
3. Framework akan terdeteksi otomatis sebagai **Next.js**. Jangan klik
   Deploy dulu — isi Environment Variables pada langkah 3 di bawah
   (bagian **Environment Variables** ada di halaman yang sama).

### Cara B — Vercel CLI dari komputer

```bash
npm install -g vercel
cd dashboard-saldo-phantom-vercel
vercel
```

Ikuti pertanyaan di layar (login dan buat proyek baru), lalu isi
Environment Variables lewat dashboard Vercel (langkah 3) dan jalankan
`vercel --prod` untuk deploy produksi.

## Langkah 3 — Isi Environment Variables di Vercel

Di Vercel: **Project → Settings → Environment Variables**, tambahkan
empat variabel ini (untuk environment **Production**, dan Preview bila mau):

| Nama | Isi |
|---|---|
| `ADMIN_PASSWORD` | Kata sandi admin buatanmu sendiri. Buat yang kuat dan unik — ini yang kamu pakai untuk masuk ke `/admin`. |
| `SESSION_SECRET` | String acak yang panjang untuk menandatangani sesi login. Contoh cara membuat: jalankan `openssl rand -hex 32` di terminal, atau ketik 40+ karakter acak. |
| `SUPABASE_URL` | Project URL dari Supabase (langkah 1). |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key dari Supabase (langkah 1). Rahasia — hanya di sini tempatnya. |

Setelah semua terisi, klik **Deploy** (atau **Redeploy** bila sudah pernah
deploy). Setiap kali mengubah Environment Variables, lakukan redeploy agar
perubahannya berlaku.

## Langkah 4 — Coba dashboard-nya

1. Buka tautan Vercel yang diberikan (misalnya
   `https://dashboard-saldo-phantom.vercel.app`).
2. Dashboard langsung menampilkan saldo 8 akun. Tekan
   **"Cek saldo sekarang"** untuk membaca ulang dari blockchain dan
   mencatatnya ke riwayat.
3. Buka `/admin`, masuk dengan `ADMIN_PASSWORD` yang kamu buat, lalu coba
   tambah/ubah/hapus akun. Perubahan tersimpan di Supabase dan langsung
   tampil di dashboard.
4. Bagikan tautan dashboard ke temanmu. Siapa pun yang punya tautan bisa
   melihat saldo dan menekan tombol cek, tetapi hanya kamu yang bisa
   masuk admin dan mengubah daftar akun.

## Bila Supabase belum dihubungkan

Dashboard tetap bisa dibuka dan saldo tetap dibaca dari blockchain memakai
8 akun tercatat, tetapi:

- tambah/ubah/hapus akun **tidak tersimpan** (tombol simpan di admin
  nonaktif dan ada pemberitahuan yang jelas), dan
- riwayat pengecekan tidak tercatat.

Sambungkan Supabase (langkah 1 dan 3) agar semuanya tersimpan permanen.

## Menjalankan di komputer sendiri (opsional)

```bash
npm install
cp .env.example .env.local   # lalu isi nilainya
npm run dev
```

Buka `http://localhost:3000`.

## Catatan keamanan

- Ganti `ADMIN_PASSWORD` bila kamu merasa kata sandi itu diketahui orang
  lain, lalu redeploy. Sesi login lama tetap berlaku sampai 7 hari;
  untuk memutus semua sesi sekaligus, ganti juga `SESSION_SECRET`.
- Jangan membagikan tautan `/admin` beserta kata sandinya ke siapa pun.
- Jangan pernah mengunggah file `.env.local` ke repositori GitHub.
- Alamat publik aman dibagikan; recovery phrase/private key tidak akan
  pernah diminta oleh dashboard ini.
