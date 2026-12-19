# Deploy kirimkopi milikmu sendiri

[English](deploy.md)

Panduan ini membawamu dari nol sampai punya halaman tip yang bisa menerima pembayaran uji coba, lalu sampai menerima uang sungguhan. Yang kamu perlukan: akun GitHub, sekitar 30 menit, dan nanti KTP serta rekening bank atas namamu sendiri.

kirimkopi di-host sendiri. Kamu menjalankan salinanmu sendiri di akun Cloudflare milikmu, dan pendukung membayar ke akun Midtrans milikmu. Tidak ada orang lain yang memegang uangmu, dan tidak ada biaya platform.

## Sebelum mulai

- **Akun Midtrans harus milikmu sendiri.** Daftarkan sendiri sebagai perorangan, dengan KTP-mu dan rekening bank atas namamu. Kalau ada yang membantumu memasang halaman ini, mereka harus menghubungkan akun Midtrans *milikmu*, bukan milik mereka. Midtrans melarang menerima pembayaran untuk orang lain.
- **Sudah menerima QRIS di tempat lain** (GoPay Merchant, QRIS toko)? Midtrans hanya mengizinkan satu QRIS per KTP. Pendaftaran kedua bisa membuat pembayaran dialihkan ke QRIS yang sudah ada. Tanyakan dulu ke Midtrans sebelum mendaftar.
- **Biaya:** Midtrans memungut 0–0,7% per pembayaran QRIS. Cek halaman harga Midtrans untuk tarif terbaru.
- **Pajak tanggung jawabmu.** Tip adalah penghasilanmu. kirimkopi tidak melaporkan atau memotong apa pun, jadi cek sendiri kewajiban pajakmu.

## 1. Buat kunci rahasia

Halamanmu memerlukan satu kunci rahasia berisi minimal 32 karakter acak, bernama `KIRIMKOPI_SECRET`. Kamu menempelkannya saat deploy dan sekali lagi di langkah 1 penyiapan, untuk membuktikan halaman ini milikmu.

Buat dengan pembuat kata sandi: [generator Bitwarden](https://bitwarden.com/password-generator/), atur panjangnya 40 karakter. Atau jalankan ini di terminal:

```sh
openssl rand -base64 32
```

**Simpan salinannya di pengelola kata sandi.** Cloudflare tidak akan menampilkannya lagi. Kalau nanti diganti, kamu akan keluar dari admin dan harus mengisi lagi key Midtrans dan kata sandi admin.

## 2. Deploy ke Cloudflare

1. Buat akun gratis di [dash.cloudflare.com](https://dash.cloudflare.com/sign-up) kalau belum punya.
2. Tekan tombol ini:

   [![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/akabane-er/kirimkopi)

3. Hubungkan akun GitHub-mu saat diminta. Cloudflare menyalin kirimkopi ke GitHub-mu, membuat database (`DB`) dan penyimpanan gambar (`IMAGES`), lalu membangun halamannya.
4. Saat diminta `KIRIMKOPI_SECRET`, tempel kunci rahasiamu. Biarkan nama bawaan (`kirimkopi`) untuk Worker dan database, karena panduan ini memakainya.
5. Tunggu build selesai (2–3 menit). Halamanmu ada di `https://kirimkopi.<subdomain-mu>.workers.dev`.

**Kalau halaman deploy tidak meminta kunci rahasia:** buka Cloudflare → **Workers & Pages** → **kirimkopi** → **Settings** → **Variables and Secrets** → **Add**. Pilih tipe **Secret**, beri nama `KIRIMKOPI_SECRET`, tempel nilainya, lalu tekan **Deploy**.

## 3. Ambil key sandbox Midtrans

Sandbox adalah mode uji coba Midtrans: pembayarannya palsu dan tidak ada uang yang berpindah. Pakai untuk mencoba halamanmu sebelum mendaftar pembayaran sungguhan.

1. Daftar di [dashboard.midtrans.com](https://dashboard.midtrans.com/register). Akun baru langsung bisa memakai sandbox.
2. Pastikan dashboard berada di mode **Sandbox** (sakelarnya ada di bagian atas).
3. Buka **Settings** → **Access Keys**. Biarkan tab ini terbuka: kamu perlu **Server Key** (`SB-Mid-server-…`) dan **Client Key** (`SB-Mid-client-…`).

## 4. Jalankan penyiapan

Buka `https://<halamanmu>/setup`.

1. **Akun admin.** Isi email, kata sandi minimal 10 karakter, dan `KIRIMKOPI_SECRET`. Akun ini cuma satu, milikmu.
2. **Hubungkan Midtrans.** Pilih **Sandbox (uji coba)**, lalu tempel server key dan client key. Tekan **Uji koneksi**, dan seharusnya muncul "Terhubung ke Midtrans Sandbox".
   - Salin **URL notifikasi pembayaran (webhook)** di langkah ini. Di Midtrans, buka **Settings** → **Payment** → **Notification URL**, tempel, lalu simpan. **Tanpa ini status tip tidak akan berubah menjadi Dibayar.**
3. **Profil kreator.** Isi nama dan bio singkat. Semuanya bisa diubah nanti di **Pengaturan** → **Halaman kreator**.

Sekarang halamanmu menampilkan lencana **Mode sandbox**. Untuk mencobanya, buka halamanmu, pilih jumlah, lalu bayar dengan [simulator QRIS Midtrans](https://simulator.sandbox.midtrans.com/v2/qris/index). Salin alamat gambar QR (klik kanan → Copy image address), tempel di sana, lalu tekan bayar. Halaman status seharusnya berubah menjadi ucapan terima kasih, dan tip muncul di **Riwayat tip** dengan status **Lunas**.

## 5. Pakai domain sendiri

Midtrans memeriksa halamanmu lewat URL-nya, dan kolom **Merchant URL** di Midtrans harus **kurang dari 25 karakter**. `kirimkopi.namamu.workers.dev` biasanya terlalu panjang, dan domain sendiri juga terlihat lebih tepercaya. Contoh yang muat: `kopi.namamu.id`.

1. Tambahkan domainmu ke Cloudflare (**Add a domain** di beranda dashboard), lalu arahkan nameserver di tempat kamu membeli domain ke Cloudflare.
2. Buka **Workers & Pages** → **kirimkopi** → **Settings** → **Domains & Routes** → **Add** → **Custom domain**. Isi domainnya, misalnya `kopi.namamu.id`. HTTPS dipasang otomatis.
3. Di Midtrans, ganti **Notification URL** ke domain baru: `https://kopi.namamu.id/api/midtrans/notification`.

## 6. Mulai menerima pembayaran sungguhan

### Siapkan halamannya

Midtrans memeriksa situsmu secara manual. Sebelum mendaftar:

- [ ] Halaman bisa dibuka publik di domainmu sendiri, tanpa tulisan "segera hadir".
- [ ] Bio menjelaskan siapa kamu dan apa karyamu (video, gambar, tulisan, open source), dengan tautan ke kanal-kanalmu.
- [ ] Harga kopi dalam Rupiah terlihat. kirimkopi menampilkannya secara bawaan.
- [ ] Di **Pengaturan** → **Halaman kreator** → **Kontak & ketentuan**, isi nama sesuai identitas, email, WhatsApp, dan kota. Semuanya tampil di halaman **Ketentuan** yang dibaca Midtrans. Di mode Produksi, halamanmu tidak menerima tip sampai keempatnya terisi.
- [ ] Halamanmu tidak dibingkai sebagai amal, penggalangan dana, giveaway, atau undian, dan tidak menjual joki atau konten dewasa. Midtrans menolaknya, dan halaman Ketentuan melarangnya.
- [ ] Di dashboard Midtrans, **Merchant Name** tanpa simbol dan **Merchant URL** memakai domainmu sendiri, kurang dari 25 karakter.

### Daftar

1. Di dashboard Midtrans, pindah ke **Production** dan selesaikan aktivasi akun: jenis usaha **Individu**, KTP, NPWP kalau punya, dan rekening bank atas namamu sendiri.
2. Aktifkan **QRIS** (sepaket dengan GoPay) di **Settings** → **Payment**. Kartu kredit dan paylater boleh dibiarkan mati.
3. Tunggu persetujuan. Midtrans akan mengabari lewat email.

### Pindahkan kirimkopi ke produksi

1. Di Midtrans **Production**, buka **Settings** → **Access Keys** dan salin key produksi (tidak diawali `SB-`).
2. Atur **Notification URL** produksi ke `https://<domainmu>/api/midtrans/notification`. Sandbox dan produksi punya pengaturan masing-masing.
3. Di kirimkopi, buka **Pengaturan** → **Integrasi** → **Ubah key**. Pilih **Produksi**, tempel key-nya, tekan **Uji koneksi**, lalu **Simpan key**.

Lencana sandbox hilang. Tip sandbox tetap tersimpan di database, tapi tidak tampil di mode produksi. Kirim tip kecil sungguhan ke dirimu sendiri untuk memastikan semuanya berjalan.

## Cadangan

- **D1 Time Travel.** Cloudflare menyimpan riwayat database selama 7 hari, juga di paket Free. Untuk mengembalikan ke waktu tertentu, pasang Node.js lalu jalankan:

  ```sh
  npx wrangler login
  npx wrangler d1 time-travel restore kirimkopi --timestamp=2026-12-01T10:00:00+07:00
  ```

  Pemulihan mengganti semua data setelah waktu itu, termasuk tip yang masuk belakangan.
- **Ekspor CSV.** Data yang lebih lama dari 7 hari tidak bisa dipulihkan, jadi ekspor secara rutin. Buka **Riwayat tip** → **Ekspor CSV**, kosongkan tanggal untuk semua waktu, dan simpan filenya di tempat aman. Sebulan sekali sudah kebiasaan yang baik.

## Pembaruan

Tombol Deploy membuat salinan kirimkopi di GitHub-mu, bukan fork, jadi tombol **Sync fork** di GitHub tidak ada. Untuk memperbarui, pasang [git](https://git-scm.com/downloads) lalu jalankan ini dengan alamat repositorimu sendiri:

```sh
git clone https://github.com/<kamu>/kirimkopi.git
cd kirimkopi
git pull --no-rebase https://github.com/akabane-er/kirimkopi.git main
git push
```

Setelah push, Cloudflare membangun ulang halamanmu dan menjalankan migrasi database baru secara otomatis.

## Kalau ada masalah

- **Tip tetap Menunggu setelah dibayar.** Notification URL di Midtrans belum diisi, salah, atau diisi untuk mode yang lain. Di **Pengaturan** → **Integrasi**, **Notifikasi terakhir** menunjukkan apakah Midtrans sudah pernah menghubungi halamanmu.
- **"Midtrans menolak key ini".** Server key tersalin tidak utuh, atau modenya tidak cocok: key `SB-` hanya untuk Sandbox.
- **Lupa kata sandi admin.** Di Cloudflare, buka **Storage & Databases** → **D1** → **kirimkopi** → **Console**, lalu jalankan `DELETE FROM admin;`. Setelah itu buka `/setup` dan buat akun lagi dengan `KIRIMKOPI_SECRET`. Halaman dan tip tetap aman.
- **Login gagal atau sangat lambat.** Paket Workers Free membatasi CPU 10 ms per permintaan, dan pemeriksaan kata sandi memakai sekitar 7 ms. Kalau login gagal dengan error Cloudflare (1102), upgrade ke [Workers Paid](https://developers.cloudflare.com/workers/platform/pricing/) (US$5 per bulan).
