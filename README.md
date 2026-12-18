# LokalVerify — tiga peran pengguna

Prototipe verifikasi dan pelacakan gula kelapa lokal yang memadukan analisis berbasis aturan (simulasi AI), catatan lokal berantai hash, QR Code, chatbot katalog, serta modul smart contract Solidity (GulaTrace) dengan Hardhat.

## Menjalankan website (Windows PowerShell)

Dari folder yang berisi package.json:

    npm ci
    npm run dev

Buka URL yang ditampilkan oleh Vite (biasanya http://127.0.0.1:5173).
Gunakan Node.js 22 LTS yang kompatibel dengan proyek. Instalasi pertama membutuhkan internet.

| Peran | Username | Password demo |
|---|---|---|
| Admin | admin | AdminLV2026! |
| Produsen | produsen | ProdusenLV2026! |
| Konsumen | konsumen | KonsumenLV2026! |

Admin dapat memeriksa dan mengesahkan secara lokal; Produsen mendaftarkan produk sendiri; Konsumen melihat dan melacak produk. Chat Produk tersedia setelah login. Untuk menguji alur bersama, ganti akun pada browser yang sama karena katalog dan ledger disimpan dalam localStorage.

## Menjalankan blockchain (opsional untuk web, diperlukan untuk demo blockchain asli)

Baca blockchain/README.md. Jalankan node Hardhat dan deploy GulaTrace. Frontend memakai src/chain-config.json untuk membaca status dan event kontrak. Login username/password mengembalikan mode Simulasi; mutasi produk dari tiga peran tersebut disimpan lokal, bukan transaksi on-chain. Mengaktifkan node saja tidak mengubah mode login menjadi transaksi on-chain. Wallet Phantom yang tersedia tidak otomatis mengubah mode login.

## Chat produk

Mode dasar berbasis katalog berjalan tanpa API key. AI generatif opsional: pada terminal PowerShell terpisah, atur OPENAI_API_KEY dan OPENAI_MODEL (dengan kredensial dan model yang valid), lalu jalankan npm run chat. Jangan menyimpan API key asli di repository.

## Build dan batasan

    npm run build
    npm run preview

Untuk demo login gunakan Vite dev/preview karena middleware autentikasi berada di server Vite; hosting statis hasil dist saja belum menyediakan API autentikasi. Password demo hanya untuk pengujian. Data produk dan otorisasi mutasi berada pada browser; belum layak sebagai aplikasi produksi. Analisis skor berbasis aturan, bukan model AI terlatih. Smart contract adalah prototipe pendidikan.

Folder node_modules, dist, cache, artifacts dan riwayat .git tidak disertakan dalam ZIP pengumpulan; dependensi dan hasil kompilasi dapat dibuat ulang. Seluruh kode sumber dan lockfile dipertahankan. Lihat PANDUAN_REVISI.md untuk penjelasan tambahan.
