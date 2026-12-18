# LokalVerify — tiga akun
Jalankan `npm ci` lalu `npm run dev`. Buka URL yang muncul. Login melalui pilihan role dan username/password.

| Role | Username | Password demo |
|---|---|---|
| Admin | admin | AdminLV2026! |
| Produsen | produsen | ProdusenLV2026! |
| Konsumen | konsumen | KonsumenLV2026! |

Admin memeriksa dan mengesahkan produk dari halaman detail, melihat semua produk dan reset demo. Produsen mendaftarkan produk dan melihat daftar miliknya. Konsumen melacak dan membaca produk. Chat Produk tersedia setelah login. Tidak ada login wallet bebas atau pendaftaran akun tambahan.

Autentikasi berjalan melalui middleware server Vite, password dibandingkan di server, sesi cookie HttpOnly. Sesi berakhir setelah 8 jam atau restart server. Password demo dapat diganti dengan variabel lingkungan LV_PASSWORD_ADMIN, LV_PASSWORD_PRODUSEN, LV_PASSWORD_KONSUMEN sebelum menjalankan server. Jangan gunakan password demo untuk produksi. Data produk dan otorisasi mutasi katalog masih lokal pada browser; ini bukan sistem produksi aman. Kontrak Hardhat lama dipertahankan sebagai referensi dan pembacaan blockchain; akun login baru tidak menandatangani transaksi blockchain nyata. Catatan produk baru menggunakan simulasi lokal. Chat berbasis katalog tetap berfungsi; AI generatif opsional dengan OPENAI_API_KEY dan OPENAI_MODEL lalu npm run chat di terminal terpisah.
