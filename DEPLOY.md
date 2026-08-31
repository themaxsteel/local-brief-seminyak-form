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
| `scripts/gen-config.js` | Membuat `dist/config.js` dari Environment Variable. Hanya dipakai Vercel. |
| `vercel.json`, `package.json` | Setelan build Vercel. Diabaikan kalau hosting di Hostinger. |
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

## Alternatif — deploy ke Vercel

Vercel deploy langsung dari GitHub, jadi caranya berbeda dari Hostinger dalam
dua hal.

**Pertama: akar situs.** Halaman ada di dalam `dist/`, sementara Vercel secara
default menyajikan akar repo — itu sebabnya `/` sempat 404. `vercel.json` sudah
mengarahkan `outputDirectory` ke `dist`, jadi `dist/` menjadi akar situs dan
`/` langsung membuka form.

**Kedua: `config.js`.** File itu ada di `.gitignore`, jadi tidak ikut ke GitHub
dan tidak akan pernah sampai ke Vercel. Di sini file itu dibuat saat build oleh
`scripts/gen-config.js`, dari Environment Variable.

Yang perlu Anda lakukan sekali di dashboard Vercel:

1. Buka project → **Settings → Environment Variables**
2. Tambah variabel:
   - **Name:** `APPS_SCRIPT_URL`
   - **Value:** URL Web App Anda yang berakhiran `/exec`
   - **Environments:** centang semua (Production, Preview, Development)
3. **Save**, lalu **Deployments → ⋯ → Redeploy** pada deployment terakhir.
   Environment Variable baru tidak berlaku surut ke build yang sudah jadi.

Kalau variabelnya belum diisi, **build-nya sengaja gagal** dengan pesan
`APPS_SCRIPT_URL is not set`. Ini disengaja: lebih baik deploy-nya berhenti
daripada situsnya terbit dengan form yang diam-diam tidak bisa mengirim.

### Domain sendiri — `brief.strategistindisguise.com`

Situsnya tetap hidup di URL `.vercel.app`; subdomain ini cuma nama tambahan yang
menunjuk ke sana.

1. Vercel → project → **Settings → Domains → Add Domain** →
   `brief.strategistindisguise.com`. Vercel akan menampilkan record yang harus
   dipasang — **pakai nilai yang ditampilkan di layar itu**, bukan yang dihafal,
   karena target CNAME Vercel pernah berubah.
2. Hostinger hPanel → **Domains → strategistindisguise.com → DNS / Nameservers**,
   tambah satu record:

   | Type  | Name    | Points to             | TTL   |
   |-------|---------|-----------------------|-------|
   | CNAME | `brief` | `cname.vercel-dns.com` | 14400 |

3. Tunggu propagasi (biasanya 5–30 menit). Status di halaman Domains Vercel
   berubah jadi **Valid Configuration** dan sertifikat SSL terbit sendiri.

Karena ini subdomain, tidak ada record lama yang perlu dihapus. **Jangan sentuh
MX, TXT, SPF, DKIM, DMARC** — itu punya email, bukan web.

Sisi kode tidak ada yang perlu diubah: form mengirim ke URL Apps Script yang
absolut, dan Apps Script tidak memfilter origin, jadi domain baru langsung jalan
begitu DNS-nya nyambung.

Beralih ke Hostinger nanti tidak membatalkan apa pun di sini — `vercel.json`,
`package.json`, dan `scripts/` cukup diabaikan, dan `dist/config.js` dibuat
manual seperti di Langkah 3.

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
dari tiga ini: `config.js` belum terupload (atau `APPS_SCRIPT_URL` belum
diisi di Vercel), URL-nya salah tempel, atau **Who has access** belum disetel
ke `Anyone`.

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
  (URL-nya berubah), perbarui `dist/config.js` di Hostinger atau
  `APPS_SCRIPT_URL` di Vercel, lalu deploy ulang.
- **Foto venue resolusinya 575×719.** Cukup untuk lingkaran di form, tapi untuk
  latar halaman thank-you di layar lebar harus di-upscale dan akan terlihat agak
  lunak. Kalau ada versi resolusi lebih tinggi, ganti kedua file `.webp`-nya.
- **Kuota Apps Script akun gratis** jauh di atas kebutuhan acara 50 kursi.
