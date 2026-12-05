# PROMPT_seed_demo — skrip seed akun demo Better Habit

Buat SATU berkas baru: `scripts/seed-demo.mjs` (Node ESM murni, tanpa TypeScript, tanpa dependensi baru; pakai `@supabase/supabase-js` yang sudah terpasang). Jangan ubah berkas lain. Jangan menjalankan perintah shell (setiap percobaan perintah mengakhiri tugas); hanya baca dan tulis berkas. Tanpa commit/push, tanpa DB, tanpa credential.

## Baca dulu
`lib/types.ts` (Habit, kategori, frekuensi), `utils/habit-stats.ts` (`todayWIB`, cara streak dihitung), `hooks/useHabitLogs.ts`.
Kolom tambahan tabel `habits` di produksi: `daily_target` int 1..99, `target_days smallint[]` (0=Minggu..6=Sabtu, null=tiap hari), `show_in_daily_sync bool`, `deadline_time time`, `paused_from date`, `paused_until date`. `habit_completions`: `habit_id, user_id, date, note, created_at, done_at time` (boleh banyak baris per hari bila daily_target > 1).

## Pemakaian
`SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… DEMO_EMAIL=… DEMO_PASSWORD=… node scripts/seed-demo.mjs`
- Keempat env wajib; jangan pernah mencetak password atau key.
- `createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })`.
- Pengaman: DEMO_EMAIL harus diawali `demo.` → selain itu throw (mencegah menimpa akun asli).
- Cari user lewat `auth.admin.listUsers({ page, perPage: 1000 })` (loop halaman) berdasarkan email. Tidak ada → `auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Akun Demo" } })`. Ada → `auth.admin.updateUserById(id, { password })`.
- Idempoten: hapus SEMUA `habits` milik user demo itu saja (`.delete().eq("user_id", demoId)`; completions ikut cascade), lalu isi ulang. Tidak ada query tanpa filter `user_id = demoId`.

## Data (deterministik: PRNG mulberry32 seed tetap)
Tanggal WIB: hari ini = `new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta"}).format(new Date())`; rentang 30 hari terakhir termasuk hari ini (hari ini hanya sebagian habit tercentang, supaya ada yang bisa dicentang di rekaman).
8 habit (sort_order 1..8, created_at 40 hari lalu):
1. Sholat Subuh berjamaah — spiritual, daily, deadline_time 05:00, kepatuhan ~90%, done_at 04:35–05:10
2. Tilawah 1 juz — spiritual, daily, ~75%
3. Olahraga 30 menit — kesehatan, weekly, target_days [1,3,5], monthly_goal 12, ~85% di hari target saja
4. Minum air 8 gelas — kesehatan, daily, daily_target 8 (tiap hari 5–8 baris completion), ~80% hari penuh
5. Baca buku 20 halaman — karir, daily, target_time 21:00, ~70%
6. Catat pengeluaran — keuangan, daily, ~85%
7. Telepon orang tua — relasi, weekly, target_days [0], ~100%
8. Tidak main HP sebelum tidur — tracking_type negative, kesehatan, daily (completion = hari "kambuh", ~15% hari saja)
show_in_daily_sync true untuk 1,3,6. monthly_goal habit harian 25. description singkat 1 kalimat. Buat streak saat ini yang menarik: habit 1 dan 6 tercentang 12+ hari terakhir berturut-turut (termasuk kemarin).
Completion: `created_at` = tanggal itu + done_at (atau jam acak wajar) zona +07:00 dalam ISO; note sesekali (10%) kalimat pendek.
Insert habit dengan `.insert([...]).select("id,name")`; insert completions per batch 500.
Akhir: cetak `Seed demo selesai: <n> habit, <m> centang, user <id>`. Error → console.error(message) + process.exitCode = 1.
