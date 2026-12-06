# NovelKu

Starter full-stack platform novel digital berbasis Next.js + Supabase.

## Yang sudah disiapkan
- Landing page NovelKu dengan visual editorial, responsive layout, dan komponen brand SVG.
- Jelajahi katalog novel, detail novel, dan reader.
- Login/register Supabase Auth.
- Profil pembaca, EXP, level, dan leaderboard.
- Membership Free/Premium (halaman dan struktur data).
- Admin route dengan pemeriksaan role dari tabel `profiles`.
- Upload cover novel ke Supabase Storage.
- SQL schema untuk genre, novel, volume, arc, chapter, progress, bookmark, achievement, membership, transaksi, iklan.
- RLS untuk membatasi pengelolaan konten ke admin.
- RPC `complete_chapter` untuk pemberian EXP satu kali per chapter per user.

## Persiapan lokal

1. Install Node.js 20 atau lebih baru.
2. Buat project Supabase.
3. Buka Supabase SQL Editor, jalankan seluruh isi `supabase/schema.sql`.
4. Salin `.env.example` menjadi `.env.local`, lalu isi:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. Jalankan:
   ```bash
   npm install
   npm run dev
   ```
6. Buka `http://localhost:3000`.

## Jadikan akun sebagai admin

1. Daftar akun lewat `/register`.
2. Verifikasi email jika konfirmasi email diaktifkan.
3. Di Supabase SQL Editor jalankan:
   ```sql
   update public.profiles
   set role = 'admin'
   where id = (
     select id from auth.users where email = 'EMAIL_ADMIN_KAMU'
   );
   ```
4. Buka `/admin`.

Jangan pernah memberi role admin melalui form publik. Role hanya diubah melalui SQL Editor/operasi server yang dipercaya.

## Penting: status implementasi

Ini adalah **fondasi MVP yang dapat dikembangkan**, bukan layanan produksi yang sudah terhubung ke akun Supabase milikmu. Kamu tetap perlu membuat project Supabase dan memasukkan kredensialnya sendiri.

- Upload TXT dan pengelolaan volume/arc/chapter melalui UI admin belum diselesaikan di build awal ini; tabel database dan relasinya sudah disiapkan.
- Tombol bookmark pada detail novel masih berupa UI awal.
- Payment gateway belum diaktifkan. Jangan menandai transaksi sebagai paid dari frontend. Status Premium harus diberikan oleh webhook server-side yang memverifikasi signature provider pembayaran.
- Slot iklan masih placeholder. Hubungkan jaringan iklan yang sesuai setelah memiliki akun publisher dan kebijakan iklan.
- EXP saat ini diberikan oleh RPC ketika tombol selesai ditekan. Untuk rilis publik, tambahkan pencatatan progress bertahap dan validasi durasi/rasio baca di server; jangan menganggap klik tombol sebagai bukti pembacaan yang pasti.
- Sistem level memakai kebutuhan EXP `level * 100`. Sesuaikan rumus jika ingin kurva level lain.
- Untuk mencegah pengubahan data profil sensitif, admin/membership perlu diproses melalui fungsi server terverifikasi. Kebijakan RLS telah membatasi perubahan role dan membership oleh pengguna biasa.

## Deployment Vercel
Import repository ke Vercel, tambahkan dua environment variable Supabase yang sama, lalu deploy.

## Identitas visual
- UI: DM Sans
- Headings: Playfair Display
- Reader: Playfair Display
- Palet: warm paper, charcoal, muted gold
- Cover target: 9:16 (validasi ukuran file perlu ditambahkan di form produksi)


## Build fix
The Supabase server cookie adapter explicitly types `cookiesToSet` so TypeScript strict mode can compile it.
