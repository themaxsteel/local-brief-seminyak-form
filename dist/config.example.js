// Salin file ini menjadi `config.js` di folder yang sama, lalu isi endpoint-nya
// dengan URL Web App dari Apps Script (Deploy > New deployment, bentuknya
// berakhiran /exec).
//
// `config.js` sengaja tidak ikut ke Git — lihat .gitignore. URL itu adalah
// pintu tulis ke Spreadsheet pendaftaran, jadi jangan ditaruh di repo publik.
window.TLB_CONFIG = {
  endpoint: "https://script.google.com/macros/s/PASTE_YOUR_DEPLOYMENT_ID/exec"
};
