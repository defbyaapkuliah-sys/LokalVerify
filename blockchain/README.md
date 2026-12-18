# GulaTrace — Hardhat lokal

Modul smart contract Solidity untuk demonstrasi blockchain lokal. Hardhat menjalankan node uji, bukan blockchain publik.

## Terminal 1 — menjalankan node
Dari root proyek:

    cd blockchain
    npm ci
    npm run node

Terminal harus tetap terbuka. Jangan gunakan akun/kunci test Hardhat pada jaringan publik.

## Terminal 2 — kompilasi, pengujian dan deployment
Buka terminal baru dari root proyek:

    cd blockchain
    npm run compile
    npm test
    npm run deploy

Deployment ke localhost memperbarui src/chain-config.json. Node berjalan pada http://127.0.0.1:8545. Jika node dihentikan, data blockchain lokal hilang; jalankan node dan deploy kembali. Instalasi dan kompilasi awal membutuhkan internet.

## Terminal 3 — website
Buka terminal baru dari root proyek:

    npm ci
    npm run dev

Buka URL Vite. Login sebagai Admin dan buka menu Blockchain untuk membaca event kontrak di node lokal. Data contoh dan produk baru melalui login tiga peran dicatat pada penyimpanan browser: akun tersebut bermode Simulasi. Jangan menganggap produk otomatis tercatat di smart contract setelah deploy. Tampilan aktual hanya dapat membaca batch yang benar-benar ada pada kontrak.

## Perbedaan peran
Kontrak lama memiliki Produsen, Pemeriksa, Validator, Admin, dan publik, serta membutuhkan dua suara validator. UI saat ini menggunakan tiga akun (Admin, Produsen, Konsumen). Karena itu, tes kontrak mendemonstrasikan logika on-chain secara terpisah dari alur tiga akun web. Penggabungan/penandatanganan transaksi asli dari tiga akun belum terimplementasi.

Kontrak belum diaudit dan hanya untuk pengujian pendidikan. Konfigurasi Sepolia tersedia untuk eksperimen terpisah, bukan syarat demo lokal. Jangan commit private key atau API key.
