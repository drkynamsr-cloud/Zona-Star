# Zona Star — Website berbagi bakat

Website sederhana untuk menampilkan video dance, menyanyi, musik, olahraga, seni, dan bakat lainnya.

## Fitur
- Daftar dan masuk menggunakan email.
- Upload video MP4, WebM, atau MOV (maksimal 50 MB).
- Feed video publik.
- Like, komentar, follow, dan bagikan halaman.
- DM pribadi antar pengguna yang sudah masuk.

## Penting: GitHub Pages dan Supabase
GitHub Pages hanya menayangkan file website (HTML, CSS, JavaScript). GitHub Pages **tidak menyediakan database, akun pengguna, penyimpanan video, atau server DM**. Karena itu project ini memakai Supabase sebagai backend gratis dengan batas penggunaan sesuai paketnya.

## Cara menjalankan dan menerbitkan

### 1. Buat backend Supabase
1. Buka https://supabase.com dan buat project baru.
2. Setelah project siap, buka **SQL Editor**.
3. Buka file `supabase.sql` dari folder project ini, salin seluruh isinya, lalu jalankan di SQL Editor.
4. Buka **Project Settings → API** (atau Data API sesuai tampilan dashboard).
5. Salin **Project URL** dan **anon/public key**. Jangan pernah menaruh `service_role` key di website.

### 2. Sambungkan website
1. Buka `app.js`.
2. Ganti `ISI_SUPABASE_PROJECT_URL` dengan Project URL.
3. Ganti `ISI_SUPABASE_ANON_KEY` dengan anon/public key.
4. Simpan file.

### 3. Tes di komputer
Buka folder project di VS Code. Jalankan `index.html` menggunakan ekstensi Live Server, atau gunakan server lokal sederhana. Tes daftar akun, login, upload, like, komentar, follow, dan DM.

### 4. Upload ke GitHub
1. Buat repository baru di GitHub, misalnya `zona-star`.
2. Upload `index.html`, `style.css`, `app.js`, `supabase.sql`, dan `README.md` ke repository.
3. Buka **Settings → Pages**.
4. Pada **Build and deployment**, pilih **Deploy from a branch**.
5. Pilih branch `main` dan folder `/ (root)`, lalu Save.
6. Tunggu proses selesai. GitHub akan memberi alamat website Pages.

## Pengaturan keamanan yang disarankan
- Aktifkan verifikasi email di Supabase Auth.
- Jangan izinkan pengguna mengunggah data pribadi, alamat, nomor telepon, atau konten yang bukan miliknya.
- Karena platform ini dapat digunakan siswa/remaja, sebaiknya mulai dari komunitas terbatas dan ada guru/admin yang memoderasi konten.
- DM dan video publik dapat menimbulkan risiko. Buat aturan komunitas, mekanisme lapor/blokir, dan prosedur penanganan sebelum mengundang banyak orang.
- Batasi ukuran/jenis file dan pantau pemakaian storage.
- `anon/public key` memang digunakan di frontend; keamanan data bergantung pada Row Level Security (RLS). Jangan pernah memasukkan `service_role` key.

## Catatan
Ini adalah starter project untuk belajar, bukan platform produksi yang sudah dimoderasi. Tombol bagikan membagikan alamat halaman feed, bukan tautan unik video. Untuk peluncuran publik yang lebih luas, tambahkan halaman profil, penghitung like, notifikasi, lapor/blokir, moderasi video/komentar, dan aturan penggunaan.
