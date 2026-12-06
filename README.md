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

## Update fitur upload TXT dan katalog bab

Source update ini menambahkan:
- Upload satu atau beberapa file `.txt` dari halaman `/admin`.
- Satu file TXT tanpa heading dianggap satu bab. File TXT yang berisi beberapa bab dapat dipisah dengan heading satu baris seperti `Bab 1: Awal Perjalanan` atau `Chapter 2 - Pertemuan`.
- Pilihan beberapa genre, status novel, cover, nomor volume, dan nomor bab awal.
- Halaman detail novel menampilkan genre dan daftar bab yang dikelompokkan berdasarkan volume.
- Kartu novel menampilkan genre.
- Halaman reader memecah paragraf berdasarkan baris kosong.

### Database update untuk project Supabase yang sudah berjalan
1. Buka Supabase Dashboard → SQL Editor.
2. Jalankan seluruh isi `supabase/novelku-update.sql`.
3. Pastikan akun admin sudah memiliki `profiles.role = 'admin'`. Jika belum, sesuaikan email pada contoh UPDATE di bagian akhir file SQL, lalu jalankan perintah itu secara terpisah.
4. Deploy source terbaru ke Vercel.

Untuk instalasi database baru, jalankan `supabase/schema.sql` seperti biasa. Jangan gunakan service role key di browser.

### Format TXT yang didukung
Format satu bab per file:
- `Bab 1.txt` berisi isi bab saja → menjadi Bab 1 sesuai nomor bab awal di form.
- Pilih banyak file sekaligus → masing-masing file menjadi satu bab berurutan.

Format beberapa bab dalam satu file:
```text
Bab 1: Awal Perjalanan
Isi bab pertama...

Bab 2: Pertemuan
Isi bab kedua...
```
Baris heading harus diawali `Bab <angka>` atau `Chapter <angka>`. Teks sebelum heading pertama pada file multi-bab tidak digunakan.

## Update UI & Performance (6 Desember 2026)
- Navigasi mobile kini berupa navbar horizontal yang selalu terlihat, bukan tombol hamburger.
- Filter genre di halaman Jelajahi sudah interaktif dan genre pada detail novel mengarah ke hasil filter genre tersebut.
- Admin dapat membuka detail novel lalu memilih **Edit novel** untuk mengubah sinopsis dan cover.
- Halaman Jelajahi dan detail novel memiliki skeleton loading saat navigasi.
- Katalog mengambil relasi genre secara batch (mengurangi query berulang per novel), cover katalog menggunakan lazy loading, dan kartu novel memakai prefetch Next.js.
- Navigasi kembali mengikuti cache/scroll restoration bawaan App Router/browser. Browser dapat menampilkan halaman yang pernah dibuka dari router cache saat kembali, selama cache belum kedaluwarsa.

Catatan: fitur edit memerlukan policy UPDATE pada `public.novels` untuk admin serta policy upload pada bucket `novel-covers`. Jalankan `supabase/novelku-update.sql` bila policy dari update sebelumnya belum diterapkan.
