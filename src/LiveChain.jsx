import { useEffect, useState } from 'react'
import * as chain from './chain.js'

const card = 'bg-white rounded-xl border border-coco-100 p-5 sm:p-6'
const short = (s) => (s ? s.slice(0, 10) + '…' + s.slice(-6) : '')
const label = { BatchRegistered: 'Batch didaftarkan', InspectionRecorded: 'Pemeriksaan dicatat', ValidationRecorded: 'Pengesahan', DistributionRecorded: 'Distribusi', DisputeRaised: 'Sengketa diajukan', DisputeResolved: 'Sengketa diselesaikan', StatusChanged: 'Status berubah', RoleSet: 'Peran diatur' }

// Panel transaksi blockchain sungguhan (kontrak GulaTrace di node Hardhat)
export function LivePanel() {
  const [ev, setEv] = useState(null), [err, setErr] = useState(''), [n, setN] = useState(0)
  useEffect(() => { if (!chain.available()) return; setEv(null); setErr(''); chain.events().then(setEv).catch((e) => setErr(chain.errMsg(e))) }, [n])
  if (!chain.available()) return <div className={card}><h3 className="font-semibold">Blockchain sungguhan (Hardhat)</h3><p className="mt-1 text-sm text-coco-700">Belum aktif. Ikuti langkah di <code>blockchain/README.md</code>: jalankan <code>npx hardhat node</code>, lalu deploy kontrak. Selama belum aktif, aplikasi memakai ledger simulasi di atas.</p></div>
  return (
    <div className={card}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Blockchain sungguhan (Hardhat lokal)</h3><button className="rounded-lg border border-coco-200 px-3 py-1.5 text-sm" onClick={() => setN(n + 1)}>Muat ulang</button></div>
      <p className="mt-1 text-sm text-coco-700">Kontrak: <code className="break-all">{chain.contractAddress}</code>. Hanya hash yang disimpan di blockchain.</p>
      {err && <p role="alert" className="mt-2 text-sm text-red-600">{err}</p>}
      {!ev && !err && <p className="mt-2 text-sm text-coco-500">Memuat transaksi…</p>}
      {ev && ev.length === 0 && <p className="mt-2 text-sm">Belum ada transaksi.</p>}
      <ul className="mt-3 max-h-96 space-y-2 overflow-y-auto text-sm">{ev?.map((e, i) => (
        <li key={i} className="border-l-4 border-green-600 pl-3"><b>{label[e.name] || e.name}</b> <span className="text-coco-500">(blok {e.block})</span>
          {e.args.id && <span> · {e.args.id}</span>}{e.name === 'StatusChanged' && <span> → {chain.STATUS[Number(e.args.status)]}</span>}{e.name === 'ValidationRecorded' && <span> · {e.args.approve ? 'setuju' : 'tolak'}</span>}
          <code className="block break-all text-xs text-coco-500">tx {short(e.tx)}</code></li>))}</ul>
    </div>
  )
}

// Status produk di blockchain + pencocokan hash dengan data lokal
export function OnChainStatus({ product }) {
  const [r, setR] = useState(undefined)
  useEffect(() => { if (chain.available()) chain.getBatch(product.id).then(setR).catch(() => setR(null)) }, [product.id, product.inspection, product.community])
  if (!chain.available()) return null
  if (r === undefined) return <div className={card}><p className="text-sm text-coco-500">Memeriksa blockchain…</p></div>
  if (!r) return <div className={card}><h3 className="font-semibold">Status di blockchain</h3><p className="mt-1 text-sm text-coco-700">Produk ini belum tercatat di blockchain (mungkin data contoh). Daftarkan produk baru saat mode Hardhat aktif.</p></div>
  const match = r.provenanceHash === chain.provenanceHash(product)
  return (
    <div className={card}><h3 className="font-semibold">Status di blockchain</h3>
      <p className="mt-1">Status kontrak: <b>{chain.STATUS[r.status]}</b> · setuju {r.approvals}, tolak {r.rejections}</p>
      <p className={`mt-1 text-sm font-medium ${match ? 'text-green-700' : 'text-red-600'}`}>{match ? 'Hash data produk cocok dengan catatan di blockchain.' : 'Hash TIDAK cocok: data produk di browser berbeda dari yang tercatat di blockchain.'}</p></div>
  )
}
