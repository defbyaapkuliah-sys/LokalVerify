import { statusOf } from './lib.js'
import { ROLES } from './Wallet.jsx'
const card = 'rounded-xl border border-coco-100 bg-white p-5'
export function productsForRole(data, wallet) {
  if (wallet.role !== 'produsen') return data.products
  const address = wallet.address.toLowerCase()
  return data.products.filter(p => p.owner ? p.owner.toLowerCase() === address : data.chain.some(b => b.productId === p.id && b.type === 'REGISTRASI' && b.sender?.toLowerCase() === address) || (wallet.mode === 'Simulasi' && data.chain.some(b => b.productId === p.id && b.type === 'REGISTRASI' && b.sender === 'sistem') && p.producer === wallet.name))
}
export default function RoleDashboard({data, wallet}) {
  const role = wallet.role, ps = productsForRole(data, wallet)
  const producer = role === 'produsen', consumer = role === 'publik', inspector = role === 'pemeriksa'
  const title = consumer ? 'Konsumen' : producer ? 'Produsen' : ROLES[role]
  const queue = inspector ? ps.filter(p => !p.inspection) : role === 'validator' ? ps.filter(p => !data.chain.some(b => b.productId === p.id && b.type === 'VERIFIKASI_KOMUNITAS' && b.sender?.toLowerCase() === wallet.address.toLowerCase())) : ps
  const rows = consumer ? ps : queue
  const actions = producer ? [['verifikasi','Daftarkan produk'],['chat','Tanya produk']] : consumer ? [['lacak','Lacak / pindai QR'],['chat','Tanya produk'],['pengetahuan','Pelajari gula kelapa']] : [['lacak','Cari produk'],['chat','Tanya produk']]
  return <div className="space-y-6"><section className="rounded-2xl bg-green-800 p-7 text-white"><p className="text-green-200">Ruang kerja · {title}</p><h1 className="font-display text-3xl font-bold mt-2">Dashboard {title}</h1><p className="mt-2">Selamat datang, {wallet.name || title}. {producer ? 'Pantau produk yang Anda daftarkan.' : consumer ? 'Telusuri asal dan status produk sebelum memilih.' : 'Tinjau produk yang memerlukan tindakan Anda.'}</p><div className="mt-5 flex flex-wrap gap-2">{actions.map(([path,label]) => <a key={path} href={'#/'+path} className="rounded-lg bg-white px-4 py-2 font-semibold text-green-800">{label}</a>)}</div></section>
  <div className="grid gap-4 sm:grid-cols-3">{[[producer?'Produk saya':'Produk tersedia',ps.length],['Terverifikasi (lokal)',ps.filter(p=>statusOf(p)==='Terverifikasi').length],[consumer?'Perlu pemeriksaan':producer?'Menunggu verifikasi':'Menunggu tindakan',consumer?ps.filter(p=>statusOf(p)==='Perlu Pemeriksaan').length:producer?ps.filter(p=>statusOf(p)==='Menunggu Verifikasi').length:queue.length]].map(([label,n])=><div key={label} className={card}><p className="text-sm text-coco-700">{label}</p><p className="mt-2 text-3xl font-bold text-green-800">{n}</p></div>)}</div>
  <section className={card}><h2 className="text-xl font-bold">{producer?'Produk saya':consumer?'Katalog produk':'Antrean tugas'}</h2><p className="mt-1 text-sm text-coco-700">Status berikut berasal dari data lokal, bukan konfirmasi blockchain. Buka detail untuk melihat status blockchain.</p><div className="mt-4 grid gap-3 sm:grid-cols-2">{rows.map(p=><article key={p.id} className="rounded-lg border border-coco-100 p-4"><p className="text-xs text-coco-500">{p.id} · {p.batch}</p><h3 className="font-semibold mt-1">{p.name}</h3><p className="text-sm">{p.producer} · {p.origin}</p><p className="mt-2 text-sm text-green-800">{statusOf(p)} · Skor simulasi {p.ai.score}%</p><a href={'#/p/'+p.id} className="mt-3 inline-block rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">{producer?'Detail & QR':consumer?'Lihat detail':inspector?'Periksa produk':'Tinjau verifikasi'}</a></article>)}</div>{!rows.length&&<p className="mt-4 text-sm text-coco-500">Belum ada produk atau tugas untuk akun ini.</p>}</section></div>
}
