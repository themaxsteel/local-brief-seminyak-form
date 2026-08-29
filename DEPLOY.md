# Deploy — The Local Brief: Seminyak

Urutannya penting: **Spreadsheet dulu, baru upload ke Hostinger.** URL dari
Apps Script harus sudah ada di `dist/config.js` sebelum file-filenya naik.

---

## Isi folder

| File | Fungsi |
|---|---|
| `dist/index.html` | Halaman form + halaman thank-you. Ini yang diupload. |
| `dist/config.js` | Berisi URL Apps Script. **Tidak masuk Git**, tapi **wajib diupload**. |
| `dist/config.example.js` | Contoh isi `config.js`, untuk yang meng-clone repo. Tidak perlu diupload. |
| `dist/venue-hero.webp` | Foto lingkaran di halaman form. |
| `dist/venue-bg.webp` | Foto latar halaman thank-you. |
| `apps-script/Code.gs` | Kode yang dipasang di Google Apps Script. Tidak diupload ke Hostinger. |
| `Local Brief Seminyak Form.dc.html` | File desain asli. Simpan, jangan diupload — ini sumber kalau mau ubah tampilan. |

---

## Langkah 1 — Spreadsheet + Apps Script

1. Buka [sheets.new](https://sheets.new), beri nama misalnya
   `The Local Brief Seminyak — Registrations`.
2. Menu **Extensions → Apps Script**.
3. Hapus seluruh isi editor, lalu tempel isi `apps-script/Code.gs`.
   Simpan (Ctrl+S).
4. Klik **Deploy → New deployment**.
5. Klik ikon gerigi di kiri atas, pilih **Web app**.
6. Isi:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone` ← wajib. Pengunjung form tidak login Google,
     jadi opsi lain akan menolak semua kiriman.
7. **Deploy** → **Authorize access** → pilih akun Anda.
   Google akan menampilkan layar peringatan "Google hasn't verified this app"
   karena script ini buatan sendiri, bukan aplikasi publik:
   klik **Advanced → Go to … (unsafe) → Allow**.
8. Salin **Web app URL**-nya. Bentuknya:
   `https://script.google.com/macros/s/AKfycb…/exec`

Tab `Registrations` beserta baris header dibuat otomatis saat kiriman pertama
masuk — tidak perlu disiapkan manual.

> **Kalau nanti `Code.gs` diedit:** menyimpan saja tidak cukup. Buka
> **Deploy → Manage deployments →** ikon pensil **→ Version: New version →
> Deploy.** Tanpa itu, yang jalan tetap kode versi lama. Ini penyebab paling
> umum "sudah diperbaiki tapi kok tidak berubah".

---

## Langkah 2 — URL endpoint ✅ SUDAH

URL-nya **tidak** ditaruh di `index.html`, melainkan di `dist/config.js` yang
sengaja dikecualikan dari Git (lihat `.gitignore`). Repo GitHub-nya publik, dan
URL itu adalah pintu tulis ke Spreadsheet pendaftaran — bot perayap GitHub
memburu endpoint semacam ini.

`dist/config.js` sudah terisi URL deployment 29 Agustus 2026 dan sudah diuji.

Kalau nanti Anda membuat deployment baru (URL-nya berubah), edit satu baris di
`dist/config.js`:

```js
window.TLB_CONFIG = {
  endpoint: "https://script.google.com/macros/s/AKfycb.../exec"
};
```

Kalau Anda meng-clone repo ini di komputer lain, `config.js` tidak akan ikut —
salin `config.example.js` menjadi `config.js`, lalu isi URL-nya.

---

## Langkah 3 — Upload ke Hostinger

1. hPanel → **File Manager** (atau pakai FTP).
2. Masuk ke folder **`public_html`**.
3. Upload **isi** folder `dist/` — empat file, bukan foldernya:
   - `index.html`
   - `config.js` ← paling gampang terlewat, karena tidak ada di GitHub
   - `venue-hero.webp`
   - `venue-bg.webp`

   Keempatnya harus sejajar dalam satu folder. Kalau foto ditaruh di subfolder,
   gambarnya tidak akan muncul.

   `config.example.js` tidak perlu diupload — itu hanya contoh untuk pengembang.

   Kalau `config.js` lupa diupload, form akan menolak submit dengan pesan
   *"This form is not configured yet"* — sengaja dibuat begitu supaya
   ketahuan langsung, bukan gagal diam-diam.
4. Pastikan **SSL aktif** (hPanel → Security → SSL, gratis) dan situs bisa
   dibuka lewat `https://`. Ini bukan opsional: form ini mengirim nama, email,
   dan nomor WhatsApp orang.

---

## Langkah 4 — Tes sebelum disebar

1. Buka domain Anda, isi form dengan data uji, submit.
2. Cek Spreadsheet — barisnya harus muncul dalam hitungan detik.

   > **Lihat tab `Registrations`, bukan `Sheet1`.** Script menulis ke tab
   > tersendiri yang dibuat otomatis, letaknya di deretan tab paling bawah.
   > `Sheet1` akan selamanya kosong — itu normal, bukan tanda gagal.
3. Submit lagi dengan email yang sama → harus muncul pesan merah
   *"This email address is already registered."*
4. Hapus baris uji dari Spreadsheet sebelum form disebar ke publik.

Kalau submit gagal dan muncul *"Could not reach the server"*, hampir selalu satu
dari dua ini: URL `ENDPOINT` salah tempel, atau **Who has access** belum
disetel ke `Anyone`.

---

## Proteksi yang terpasang, dan batasnya

Yang aktif:

- **Honeypot** — field tersembunyi yang hanya diisi bot. Kiriman yang mengisinya
  dibuang diam-diam; bot tetap menerima balasan "berhasil" supaya tidak belajar
  menghindar.
- **Batas waktu isi** — kiriman di bawah 3 detik sejak halaman dibuka dibuang.
- **Blokir duplikat** — email dan nomor WhatsApp dicek ke seluruh baris yang
  sudah ada. `08123…`, `+62812…`, dan `62812…` dianggap nomor yang sama.
- **Cooldown 30 detik** per browser, mencegah double-click dan submit beruntun.
- **Cap 15 kiriman/menit** untuk seluruh endpoint, sebagai rem kalau ada script
  yang menghantam terus-menerus.
- **LockService** di sisi server, supaya dua kiriman yang datang bersamaan tidak
  lolos pengecekan duplikat berbarengan lalu sama-sama masuk.

Yang perlu Anda tahu jujurnya:

- **Rate limit per orang tidak ada.** Apps Script tidak memberikan alamat IP
  pengunjung ke kode, jadi pembatasan per-pengirim memang tidak bisa dibuat di
  sini. Cooldown 30 detik itu di browser dan bisa dilewati siapa pun yang mau
  repot. Pertahanan yang benar-benar bekerja untuk form ini adalah blokir
  duplikat dan cap global.
- **URL endpoint terlihat** di source halaman — konsekuensi yang melekat pada
  cara ini. Kalau suatu saat kena spam: buat deployment baru di Apps Script
  (URL-nya berubah), tempel URL baru ke `index.html`, upload ulang.
- **Foto venue resolusinya 575×719.** Cukup untuk lingkaran di form, tapi untuk
  latar halaman thank-you di layar lebar harus di-upscale dan akan terlihat agak
  lunak. Kalau ada versi resolusi lebih tinggi, ganti kedua file `.webp`-nya.
- **Kuota Apps Script akun gratis** jauh di atas kebutuhan acara 50 kursi.
