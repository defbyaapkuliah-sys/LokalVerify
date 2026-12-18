import { useEffect, useRef, useState } from 'react'
import ProductChat from './ProductChat.jsx'
import RoleDashboard from './RoleDashboard.jsx'
import { QRCodeSVG } from 'qrcode.react'
import * as chainApi from './chain.js'
import { LivePanel, OnChainStatus } from './LiveChain.jsx'
import { Gate, WalletButton, WalletPage, useWallet, short, allowed } from './Wallet.jsx'
import { OPT, addInspection, analyze, chainValid, dec, fmt, load, readImage, register, resetData, save, scanUrl, statusOf, verifyCommunity } from './lib.js'

const card = 'bg-white rounded-xl border border-coco-100 p-5 sm:p-6'
const btn = 'inline-flex items-center justify-center rounded-lg bg-green-700 px-5 py-2.5 font-semibold text-white hover:bg-green-800 transition-colors'
const btn2 = 'inline-flex items-center justify-center rounded-lg border border-coco-200 bg-white px-5 py-2.5 font-semibold text-coco-700 hover:bg-coco-50 transition-colors'
const inp = 'w-full rounded-lg border border-coco-200 bg-white px-3 py-2.5 focus:border-green-600'
const H2 = ({ children }) => <h2 className="font-display text-2xl sm:text-3xl font-bold text-coco-900 mb-4">{children}</h2>
const Field = ({ label, children }) => <label className="block"><span className="mb-1 block text-sm font-medium text-coco-700">{label}</span>{children}</label>
const Badge = ({ s }) => {
  const m = { Terverifikasi: 'bg-green-100 text-green-800', 'Menunggu Verifikasi': 'bg-amber-100 text-amber-800', 'Perlu Pemeriksaan': 'bg-red-100 text-red-800' }
  return <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${m[s]}`}>{s}</span>
}
const Hash = ({ h }) => <code className="block break-all rounded bg-coco-50 px-2 py-1 text-xs text-coco-700">{h}</code>
const Row = ({ k, v }) => <div className="flex flex-col sm:flex-row sm:gap-4 py-1.5 border-b border-coco-50 last:border-0"><dt className="sm:w-40 shrink-0 text-sm text-coco-500">{k}</dt><dd className="font-medium break-words">{v}</dd></div>

const NAV = [['', 'Beranda'], ['verifikasi', 'Verifikasi'], ['lacak', 'Lacak'], ['pengetahuan', 'Pengetahuan Lokal'], ['blockchain', 'Blockchain'], ['dashboard', 'Dashboard'], ['chat', 'Chat Produk']]
const parse = () => { const h = location.hash.replace(/^#\/?/, ''), i = h.indexOf('/'); return i < 0 ? [h, ''] : [h.slice(0, i), h.slice(i + 1)] }

export default function App() {
  const [data, setData] = useState(load)
  const [[page, arg], setRoute] = useState(parse)
  const [open, setOpen] = useState(false)
  useEffect(() => { save(data) }, [data])
  useEffect(() => { const f = () => { setRoute(parse()); setOpen(false); window.scrollTo(0, 0) }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  const { wallet } = useWallet()
  const nav = NAV.filter(([k]) => k === 'verifikasi' ? allowed(wallet?.role, 'register') : k === 'dashboard' || k === 'chat' ? !!wallet : k === 'blockchain' ? wallet?.role === 'admin' : true)
  const P = { data, setData }
  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-20 border-b border-coco-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <a href="#/" className="flex items-center gap-2 font-display text-xl font-bold text-green-800">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-green-700 text-white text-base">L</span>LokalVerify
          </a>
          <div className="flex items-center gap-2"><WalletButton /><button className="lg:hidden rounded-lg border border-coco-200 px-3 py-1.5 text-sm" onClick={() => setOpen(!open)} aria-label="Menu">{open ? 'Tutup' : 'Menu'}</button></div>
          <nav className="hidden lg:flex gap-1">{nav.map(([k, l]) => <a key={k} href={'#/' + k} className={`rounded-lg px-3 py-2 text-sm font-medium ${page === k ? 'bg-green-50 text-green-800' : 'text-coco-700 hover:bg-coco-50'}`}>{l}</a>)}</nav>
        </div>
        {open && <nav className="lg:hidden flex flex-col border-t border-coco-100 px-4 py-2">{nav.map(([k, l]) => <a key={k} href={'#/' + k} className="py-2.5 font-medium text-coco-700">{l}</a>)}</nav>}
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {page === '' && <Home {...P} />}
        {page === 'verifikasi' && <Verify {...P} />}
        {page === 'lacak' && <Track {...P} />}
        {page === 'pengetahuan' && <Knowledge />}
        {page === 'blockchain' && <Gate act="manage" label="Blockchain"><Chain {...P} /></Gate>}
        {page === 'dashboard' && <Gate act="dashboard" label="Dashboard">{wallet?.role === 'admin' ? <Dashboard {...P} /> : <RoleDashboard data={data} wallet={wallet} />}</Gate>}
        {page === 'chat' && <Gate act="dashboard" label="Chat Produk"><ProductChat products={data.products} /></Gate>}
        {page === 'wallet' && <WalletPage />}
        {page === 'p' && <Detail {...P} id={arg} />}
        {page === 's' && <Scan payload={arg} />}
      </main>
      <footer className="border-t border-coco-100 bg-white py-5 text-center text-sm text-coco-500">
        LokalVerify — prototipe demonstrasi. Analisis produk berbasis aturan; data katalog tersimpan di browser. Status blockchain aktual tersedia jika node terhubung.
      </footer>
    </div>
  )
}

function Home({ data }) {
  const { wallet } = useWallet()
  const ben = [['Konsumen lebih yakin', 'Cek asal dan keaslian gula kelapa hanya dengan memindai QR Code.'], ['Produsen lokal dihargai', 'Produk jujur punya jejak resmi yang membedakannya dari produk campuran.'], ['Pengetahuan lokal diakui', 'Penilaian petani dan produsen berpengalaman menjadi bagian dari bukti.'], ['Catatan tidak bisa diubah', 'Setiap pencatatan tersambung dengan hash sehingga perubahan mudah terdeteksi.']]
  const steps = [['Isi data & foto', 'Produsen mengisi ciri produk dan mengunggah foto.'], ['Analisis AI (simulasi)', 'Sistem menilai warna, bentuk, tekstur, foto, dan indikasi campuran.'], ['Verifikasi komunitas', 'Petani atau produsen berpengalaman memeriksa dan mengesahkan.'], ['Catat & bagikan QR', 'Hasil dicatat di blockchain simulasi dan diberi QR Code unik.']]
  return (
    <div className="space-y-12">
      <section className="rounded-2xl bg-green-800 px-6 py-12 text-white sm:px-12 sm:py-16">
        <p className="mb-3 text-green-200">Verifikasi keaslian gula kelapa lokal</p>
        <h1 className="font-display text-4xl font-bold sm:text-6xl">LokalVerify</h1>
        <p className="mt-4 max-w-2xl text-lg text-green-50">Sistem verifikasi keaslian produk lokal yang memadukan analisis AI, pengetahuan lokal masyarakat, dan pencatatan blockchain, dengan studi kasus gula kelapa.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={wallet ? "#/dashboard" : "#/wallet"} className="inline-flex rounded-lg bg-white px-6 py-3 font-semibold text-green-800 hover:bg-green-50">{wallet ? "Dashboard Saya" : "Mulai Verifikasi"}</a>
          <a href="#/lacak" className="inline-flex rounded-lg border border-green-300 px-6 py-3 font-semibold text-white hover:bg-green-700">Lacak Produk</a>
        </div>
        <p className="mt-6 text-sm text-green-200">{data.products.length} produk terdaftar, {data.products.filter((p) => statusOf(p) === 'Terverifikasi').length} terverifikasi.</p>
      </section>
      <section>
        <H2>Manfaat sistem</H2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{ben.map(([t, d]) => <div key={t} className={card}><h3 className="font-semibold text-green-800">{t}</h3><p className="mt-2 text-sm text-coco-700">{d}</p></div>)}</div>
      </section>
      <section>
        <H2>Cara kerja</H2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{steps.map(([t, d], i) => <li key={t} className="rounded-xl bg-coco-100 p-5"><span className="font-display text-3xl text-coco-500">{i + 1}</span><h3 className="mt-1 font-semibold">{t}</h3><p className="mt-1 text-sm text-coco-700">{d}</p></li>)}</ol>
      </section>
    </div>
  )
}

function Bar({ label, v }) {
  const c = v >= 80 ? 'bg-green-600' : v >= 55 ? 'bg-amber-500' : 'bg-red-500'
  return <div><div className="mb-1 flex justify-between text-sm"><span>{label}</span><span className="font-medium">{v}</span></div><div className="h-2 rounded-full bg-coco-100"><div className={`h-2 rounded-full ${c}`} style={{ width: v + '%' }} /></div></div>
}
function AIResult({ ai }) {
  const col = ai.score >= 70 ? 'text-green-700' : ai.score >= 55 ? 'text-amber-600' : 'text-red-600'
  return (
    <div className={card}>
      <div className="flex flex-wrap items-center gap-6">
        <div className="text-center"><div className={`font-display text-6xl font-bold ${col}`}>{ai.score}%</div><div className="text-sm text-coco-500">Skor analisis</div></div>
        <dl className="flex-1 min-w-[220px]"><Row k="Tingkat kesesuaian" v={ai.level} /><Row k="Indikasi keaslian" v={ai.indication} /><Row k="Risiko pencampuran" v={ai.mix} /></dl>
      </div>
      {ai.factors && <div className="mt-5 grid gap-3 sm:grid-cols-2">{ai.factors.map((f) => <Bar key={f.label} label={f.label} v={f.score} />)}</div>}
      {ai.photoNote && <p className="mt-4 text-sm text-coco-700"><b>Catatan foto:</b> {ai.photoNote}</p>}
      {ai.recs && <div className="mt-4"><h4 className="font-semibold">Rekomendasi pemeriksaan lanjutan</h4><ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{ai.recs.map((r) => <li key={r}>{r}</li>)}</ul></div>}
      <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">Hasil ini berasal dari <b>simulasi logika berbasis aturan</b>, bukan model AI yang sudah dilatih. Gunakan sebagai indikasi awal, bukan keputusan akhir.</p>
    </div>
  )
}

const EMPTY = { name: 'Gula Kelapa', producer: '', origin: '', batch: '', producedAt: new Date().toISOString().slice(0, 10), color: '', aroma: '', texture: '', shape: '', method: '' }
const SAMPLE = { name: 'Gula Kelapa Cetak', producer: 'Pak Slamet', origin: 'Wonosobo, Jawa Tengah', batch: 'WSB-2026-021', producedAt: new Date().toISOString().slice(0, 10), color: 'Cokelat keemasan', aroma: 'Harum khas kelapa & karamel ringan', texture: 'Padat, mudah dipatahkan, agak lengket', shape: 'Cetakan tempurung (setengah bola)', method: 'Tradisional: nira disadap & dimasak murni' }

function Verify(props) { return <Gate act="register" label="Mendaftarkan produk"><VerifyForm {...props} /></Gate> }
function VerifyForm({ data, setData }) {
  const { wallet } = useWallet()
  const [f, setF] = useState({...EMPTY, producer: wallet?.name || ''}), [img, setImg] = useState(null), [res, setRes] = useState(null), [err, setErr] = useState('')
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setRes(null) }
  const onFile = async (e) => {
    const file = e.target.files[0]; if (!file) return
    if (!file.type.startsWith('image/')) return setErr('File harus berupa gambar (JPG/PNG).')
    try { setImg(await readImage(file)); setErr(''); setRes(null) } catch { setErr('Gambar tidak dapat dibaca. Coba file lain.') }
  }
  const sel = (k, l) => <Field label={l}><select required className={inp} value={f[k]} onChange={set(k)}><option value="">Pilih...</option>{OPT[k].map((o) => <option key={o[0]}>{o[0]}</option>)}</select></Field>
  const save_ = async () => { const nd = register(data, {...f, owner: wallet.address.toLowerCase()}, img, res, wallet.address)
    try { if (wallet.mode === 'Hardhat') await chainApi.registerBatch(wallet.address, nd.products[0]) } catch (e) { return alert('Ditolak blockchain: ' + chainApi.errMsg(e)) }
    setData(nd); location.hash = '#/p/' + nd.products[0].id }
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><H2>Verifikasi Produk</H2><p className="-mt-2 text-coco-700">Isi data gula kelapa, lalu jalankan analisis AI.</p></div>
        <button type="button" className={btn2} onClick={() => { setF({...SAMPLE, producer: wallet.name}); setRes(null) }}>Isi contoh data</button></div>
      <form className={card + ' grid gap-4 sm:grid-cols-2'} onSubmit={(e) => { e.preventDefault(); setRes(analyze(f, img)) }}>
        <Field label="Nama produk"><input required className={inp} value={f.name} onChange={set('name')} /></Field>
        <Field label="Nama produsen"><input required className={inp} value={f.producer} readOnly placeholder="Contoh: Pak Slamet" /></Field>
        <Field label="Asal daerah"><input required className={inp} value={f.origin} onChange={set('origin')} placeholder="Kabupaten, Provinsi" /></Field>
        <Field label="Nomor batch"><input required className={inp} value={f.batch} onChange={set('batch')} placeholder="Contoh: WSB-2026-021" /></Field>
        <Field label="Tanggal produksi"><input type="date" required className={inp} value={f.producedAt} onChange={set('producedAt')} /></Field>
        {sel('shape', 'Bentuk produk')}{sel('color', 'Warna produk')}{sel('aroma', 'Aroma produk')}{sel('texture', 'Tekstur produk')}{sel('method', 'Metode produksi')}
        <Field label="Upload foto gula kelapa"><input type="file" accept="image/*" onChange={onFile} className={inp + ' file:mr-3 file:rounded file:border-0 file:bg-green-100 file:px-3 file:py-1 file:text-green-800'} /></Field>
        {err && <p className="text-sm text-red-600 sm:col-span-2">{err}</p>}
        {img && <div className="sm:col-span-2 flex items-center gap-3"><img src={img.url} alt="Pratinjau foto gula kelapa" className="h-24 w-24 rounded-lg object-cover" /><button type="button" className="text-sm text-red-600 underline" onClick={() => { setImg(null); setRes(null) }}>Hapus foto</button></div>}
        <div className="sm:col-span-2"><button className={btn + ' w-full sm:w-auto'}>Analisis dengan AI</button></div>
      </form>
      {res && <><AIResult ai={res} /><div className={card + ' flex flex-wrap items-center justify-between gap-3'}><p className="text-sm text-coco-700">Simpan produk ke catatan lokal dan buat QR Code.</p><button className={btn} onClick={save_}>Simpan produk & catatan lokal</button></div></>}
    </div>
  )
}

function ProductView({ p, blocks, intact }) {
  const [chainStatus, setChainStatus] = useState({ kind: 'loading' })

  useEffect(() => {
    let active = true

    async function loadStatus() {
      setChainStatus({ kind: 'loading' })

      try {
        const batch = await chainApi.getBatch(p.id)

        if (!active) return

        setChainStatus(
          batch
            ? { kind: 'chain', status: batch.status }
            : { kind: 'missing' }
        )
      } catch (error) {
        console.error('Gagal membaca status blockchain:', error)

        if (active) {
          setChainStatus({ kind: 'error' })
        }
      }
    }

    loadStatus()

    return () => {
      active = false
    }
  }, [p.id])

  const st =
    chainStatus.kind === 'chain'
      ? chainApi.STATUS[chainStatus.status] || 'Status tidak dikenal'
      : chainStatus.kind === 'missing'
        ? 'Belum tercatat di blockchain'
        : chainStatus.kind === 'error'
          ? 'Blockchain tidak tersedia'
          : 'Memuat status...'

  return (
    <div className="space-y-5">
      <div className={card}>
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm text-coco-500">ID Produk</p><h2 className="font-display text-2xl font-bold">{p.name}</h2><p className="font-mono text-sm text-green-800">{p.id}</p></div><Badge s={st} /></div>
        <div className="mt-4 flex flex-col gap-4 sm:flex-row">
          {p.img && <img src={p.img} alt={'Foto ' + p.name} className="h-40 w-40 rounded-lg object-cover" />}
          <dl className="flex-1"><Row k="Asal produk" v={p.origin} /><Row k="Produsen" v={p.producer} /><Row k="Nomor batch" v={p.batch} /><Row k="Waktu produksi" v={p.producedAt} /><Row k="Metode produksi" v={p.method} />
            {p.color && <Row k="Ciri fisik" v={`${p.color}; ${p.texture}; ${p.aroma}`} />}</dl>
        </div>
      </div>
      <div className={card}><h3 className="mb-3 font-semibold">Hasil pemeriksaan</h3>
        <dl><Row k="Analisis AI (simulasi)" v={`${p.ai.score}% - ${p.ai.level}`} /><Row k="Indikasi keaslian" v={p.ai.indication} /><Row k="Risiko pencampuran" v={p.ai.mix} />
          <Row k="Pemeriksaan lapangan" v={p.inspection ? `Kadar air ${p.inspection.moisture}% oleh ${p.inspection.inspector}` : 'Belum diperiksa'} /><Row k="Verifikasi komunitas" v={p.community ? `${p.community.decision} oleh ${p.community.validator}` : 'Belum diverifikasi'} /></dl></div>
      <div className={card}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Riwayat blockchain</h3>
          {intact !== undefined && <span className={`text-xs font-semibold ${intact ? 'text-green-700' : 'text-red-600'}`}>{intact ? 'Rantai blok valid' : 'Rantai blok tidak valid!'}</span>}</div>
        {blocks.length === 0 && <p className="text-sm text-coco-500">Belum ada catatan.</p>}
        <ul className="space-y-3">{blocks.map((b) => <li key={b.hash} className="border-l-4 border-green-600 pl-3"><p className="text-sm font-medium">Blok #{b.index} - {b.type.replace('_', ' ')}</p><p className="text-xs text-coco-500">{fmt(b.timestamp)}</p><Hash h={b.hash} /></li>)}</ul>
      </div>
    </div>
  )
}

function QRPanel({ p, blocks }) {
  const ref = useRef(), [ok, setOk] = useState(false)

  const url = `${window.location.origin}${window.location.pathname}${window.location.search}#/p/${encodeURIComponent(p.id)}`
  const dl = () => { const svg = ref.current.querySelector('svg'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' })); a.download = `QR-${p.id}.svg`; a.click() }
  const copy = async () => { try { await navigator.clipboard.writeText(url); setOk(true); setTimeout(() => setOk(false), 1500) } catch { prompt('Salin tautan:', url) } }
  return (
    <div className={card + ' text-center'}>
      <h3 className="mb-3 font-semibold">QR Code produk</h3>
      <div ref={ref} className="inline-block rounded-lg border border-coco-100 bg-white p-2"><QRCodeSVG value={url} size={260} marginSize={4} level="L" /></div>
      <p className="mt-2 font-mono text-sm text-green-800">{p.id}</p>
      <div className="mt-3 flex flex-col gap-2"><button className={btn} onClick={dl}>Unduh QR (SVG)</button><a className={btn2} href={`#/p/${encodeURIComponent(p.id)}`}>Simulasi pindai QR</a><button className={btn2} onClick={copy}>{ok ? 'Tautan tersalin' : 'Salin tautan'}</button></div>
    </div>
  )
}

function InspectionForm({ onSubmit, name }) {
  const [v, setV] = useState({ color: '', aroma: '', texture: '', shape: '', moisture: '', note: '' }), [err, setErr] = useState('')
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const sel = (k, l) => <Field label={l}><select required className={inp} value={v[k]} onChange={set(k)}><option value="">Pilih...</option>{OPT[k].map((o) => <option key={o[0]}>{o[0]}</option>)}</select></Field>
  const go = (e) => { e.preventDefault(); const m = Number(v.moisture); if (!(m > 0 && m <= 60)) return setErr('Kadar air harus antara 0 dan 60 persen.'); setErr(''); onSubmit({ ...v, moisture: m, inspector: name }) }
  return (
    <form className={card + ' space-y-3'} onSubmit={go}>
      <h3 className="font-semibold">Pemeriksaan lapangan</h3>
      {sel('color', 'Warna')}{sel('aroma', 'Aroma')}{sel('texture', 'Tekstur')}{sel('shape', 'Bentuk')}
      <Field label="Kadar air (%)"><input required type="number" step="0.1" className={inp} value={v.moisture} onChange={set('moisture')} /></Field>
      <Field label="Catatan pemeriksa"><textarea className={inp} rows="2" value={v.note} onChange={set('note')} /></Field>
      {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
      <button className={btn}>Simpan pemeriksaan ke blockchain</button>
    </form>
  )
}

const CHECKS = ['Warna', 'Aroma', 'Tekstur', 'Proses pengolahan', 'Asal bahan baku']
export const VALIDATORS = ['Pak Darmo (Petani Penyadap, 30 th)', 'Bu Wati (Ketua Kelompok Produsen)', 'Mbah Karto (Sesepuh Pengrajin Gula)', 'Bu Lastri (Produsen Berpengalaman)']
function CommunityForm({ onSubmit, voted }) {
  const { wallet } = useWallet()
  const [v, setV] = useState({ validator: wallet?.name || '', decision: 'Sesuai', checks: [], note: '' })
  const tog = (c) => setV({ ...v, checks: v.checks.includes(c) ? v.checks.filter((x) => x !== c) : [...v.checks, c] })
  if (voted) return <div className={card}><h3 className="font-semibold">Verifikasi komunitas</h3><p className="mt-1 text-sm text-coco-700">Wallet {wallet && short(wallet.address)} sudah memberi keputusan untuk produk ini. Admin hanya boleh memberikan satu keputusan per produk.</p></div>
  return (
    <form className={card + ' space-y-3'} onSubmit={(e) => { e.preventDefault(); onSubmit({ ...v, validator: wallet?.name || v.validator }) }}>
      <h3 className="font-semibold">Verifikasi komunitas</h3>
      <Field label="Pengesah (Admin)"><input readOnly className={inp} value={wallet?.name || ''} /></Field>
      <fieldset><legend className="mb-1 text-sm font-medium text-coco-700">Indikator yang sudah diperiksa</legend><div className="flex flex-wrap gap-x-4 gap-y-1">{CHECKS.map((c) => <label key={c} className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={v.checks.includes(c)} onChange={() => tog(c)} />{c}</label>)}</div></fieldset>
      <Field label="Keputusan"><select className={inp} value={v.decision} onChange={(e) => setV({ ...v, decision: e.target.value })}><option>Sesuai</option><option>Perlu Uji Lanjut</option><option>Tidak Sesuai</option></select></Field>
      <Field label="Catatan"><textarea className={inp} rows="2" value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} /></Field>
      <button className={btn}>Simpan keputusan verifikasi lokal</button>
      <p className="text-xs text-coco-500">Setelah dicatat, keputusan tidak dapat diubah; keputusan baru akan menjadi blok baru.</p>
    </form>
  )
}

function AdminDisputePanel({ id }) {
  const { wallet } = useWallet()
  const [batch, setBatch] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const refresh = async () => {
    try {
      const result = await chainApi.getBatch(id)
      setBatch(result)
      setError('')
    } catch (e) {
      setError(chainApi.errMsg(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (wallet?.mode === 'Hardhat' && wallet.role === 'admin') {
      refresh()
    } else {
      setLoading(false)
    }
  }, [id, wallet?.mode, wallet?.role])

  if (wallet?.mode !== 'Hardhat' || wallet.role !== 'admin') {
    return null
  }

  const resolve = async (approved) => {
    const decision = approved ? 'MENYETUJUI' : 'MENOLAK'

    if (!window.confirm(
      `Yakin ingin ${decision} penyelesaian sengketa produk ${id}?`
    )) return

    setBusy(true)
    setError('')
    setMessage('')

    try {
      const result = await chainApi.resolveDispute(
        wallet.address,
        id,
        approved
      )

      setBatch(result.batch)
      setMessage(
        `Sengketa berhasil diselesaikan. TX: ${result.txHash}`
      )
    } catch (e) {
      setError(chainApi.errMsg(e))
      await refresh()
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return <div className={card}>Memeriksa status sengketa...</div>
  }

  return (
    <div className={card + ' space-y-3'}>
      <h3 className="font-semibold text-lg">
        Penyelesaian Sengketa Admin
      </h3>

      <p className="text-sm text-coco-700">
        Status blockchain: {batch
          ? chainApi.STATUS[batch.status]
          : 'Produk tidak ditemukan'}
      </p>

      {batch?.status === 3 && (
        <div className="flex flex-wrap gap-3">
          <button
            className={btn}
            disabled={busy}
            onClick={() => resolve(true)}
          >
            Setujui Sengketa
          </button>

          <button
            className={btn2}
            disabled={busy}
            onClick={() => resolve(false)}
          >
            Tolak Sengketa
          </button>
        </div>
      )}

      {busy && <p>Memproses transaksi blockchain...</p>}

      {message && (
        <p className="text-sm text-green-700 break-all">
          {message}
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}

function Detail({ data, setData, id }) {
  const { wallet } = useWallet()
  const p = data.products.find((x) => x.id === id)
  if (!p) return <div className={card}>Produk <b>{id}</b> tidak ditemukan. <a className="text-green-700 underline" href="#/lacak">Kembali ke pelacakan</a></div>
  const blocks = data.chain.filter((b) => b.productId === id)
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-5"><ProductView p={p} blocks={blocks} intact={chainValid(data.chain)} /><OnChainStatus product={p} /><AdminDisputePanel id={id} /><AIResult ai={p.ai} /></div>
      <div className="space-y-5"><QRPanel p={p} blocks={blocks} /><Gate act="inspect" quiet><InspectionForm name={wallet?.name} onSubmit={async (i) => { try { if (wallet.mode === 'Hardhat') await chainApi.recordInspection(wallet.address, id, i); setData(addInspection(data, id, i, wallet.address)) } catch (e) { alert('Ditolak blockchain: ' + chainApi.errMsg(e)) } }} /></Gate>
        <Gate act="validate" quiet><CommunityForm voted={!!wallet && blocks.some((b) => b.type === 'VERIFIKASI_KOMUNITAS' && b.sender === wallet.address)} onSubmit={async (v) => { try { if (!p.inspection) throw new Error('Selesaikan pemeriksaan produk terlebih dahulu.'); const nd = verifyCommunity(data, id, v, wallet.address); if (wallet.mode === 'Hardhat') await chainApi.validate(wallet.address, id, v); setData(nd) } catch (e) { alert('Ditolak: ' + chainApi.errMsg(e)) } }} /></Gate></div>
    </div>
  )
}

function Scan({ payload }) {
  let o = null; try { o = dec(payload) } catch {}
  if (!o) return <div className={card}>QR Code tidak valid atau rusak.</div>
  return <div className="mx-auto max-w-2xl"><p className="mb-3 rounded-lg bg-green-50 p-3 text-sm text-green-900">Hasil pemindaian QR Code LokalVerify</p><ProductView p={o.p} blocks={o.b} /></div>
}


function Track({ data }) {
  const [q, setQ] = useState('')
  const [chainStates, setChainStates] = useState({})

  useEffect(() => {
    let active = true

    async function loadStatuses() {
      const entries = await Promise.all(
        data.products.map(async (p) => {
          try {
            const batch = await chainApi.getBatch(p.id)

            return [
              p.id,
              batch
                ? { kind: 'chain', status: batch.status }
                : { kind: 'missing' }
            ]
          } catch (error) {
            console.error('Gagal membaca status:', p.id, error)
            return [p.id, { kind: 'error' }]
          }
        })
      )

      if (active) {
        setChainStates(Object.fromEntries(entries))
      }
    }

    loadStatuses()

    return () => {
      active = false
    }
  }, [data.products])

  const list = data.products.filter((p) =>
    [p.id, p.batch, p.name, p.producer]
      .join(' ')
      .toLowerCase()
      .includes(q.trim().toLowerCase())
  )

  const getStatus = (id) => {
    const result = chainStates[id]

    if (!result) return 'Memuat status...'
    if (result.kind === 'error') return 'Blockchain tidak tersedia'
    if (result.kind === 'missing') return 'Belum tercatat di blockchain'

    return chainApi.STATUS[result.status] || 'Status tidak dikenal'
  }

  const statusColor = (status) => {
    if (status === 'Terverifikasi')
      return 'bg-green-100 text-green-800'

    if (status === 'Dalam sengketa' || status === 'Ditolak')
      return 'bg-red-100 text-red-800'

    if (status === 'Diperiksa')
      return 'bg-amber-100 text-amber-800'

    return 'bg-gray-100 text-gray-700'
  }

  return (
    <div className="space-y-5">
      <H2>Lacak Produk</H2>

      <div className={card}>
        <Field label="Cari berdasarkan ID produk, nomor batch, nama, atau produsen">
          <input
            className={inp}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Contoh: LV-ABC123 atau BMS-2026-001"
          />
        </Field>
      </div>

      {list.length === 0 && (
        <div className={card}>
          Tidak ada produk yang cocok.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {list.map((p) => {
          const status = getStatus(p.id)

          return (
            <a
              key={p.id}
              href={'#/p/' + p.id}
              className={card + ' block hover:border-green-600'}
            >
              <div className="flex justify-between gap-2">
                <h3 className="font-semibold">{p.name}</h3>

                <span
                  className={
                    'rounded-full px-3 py-1 text-xs font-semibold ' +
                    statusColor(status)
                  }
                >
                  {status}
                </span>
              </div>

              <p className="mt-1 font-mono text-sm text-green-800">
                {p.id}
              </p>

              <p className="text-sm text-coco-700">
                {p.producer} - {p.origin}
              </p>

              <p className="text-sm text-coco-500">
                Batch {p.batch}
              </p>
            </a>
          )
        })}
      </div>
    </div>
  )
}


function Knowledge() {
  const ind = [['Warna gula kelapa', 'Cokelat keemasan hingga cokelat tua yang merata alami. Warna terlalu pucat atau merah pekat patut dicurigai.', 'Lihat warna di cahaya alami, lalu patahkan dan periksa bagian dalamnya.'],
    ['Aroma khas kelapa', 'Harum karamel-kelapa yang lembut. Aroma menyengat atau tidak berbau menandakan ada yang berbeda.', 'Cium gula utuh, lalu cium lagi setelah dipecah.'],
    ['Tekstur gula', 'Padat, mudah dipatahkan, agak lengket di udara lembap. Kristal seragam mengkilap mirip gula pasir.', 'Patahkan dengan tangan, amati remahan, dan rasakan di lidah.'],
    ['Proses pengolahan', 'Nira disadap segar dan dimasak lama hingga mengental, tanpa tambahan gula pasir atau pewarna.', 'Tanyakan penyadap tentang waktu sadap, lama masak, dan bahan tambahan.'],
    ['Asal bahan baku', 'Nira berasal dari pohon kelapa di daerah yang disebutkan, dari penyadap yang dikenal komunitas.', 'Cocokkan nama penyadap dan kebun dengan catatan kelompok produsen.']]
  return (
    <div className="space-y-8">
      <div><H2>Pengetahuan Lokal</H2><p className="max-w-2xl text-coco-700">Petani dan produsen gula kelapa mengenali keaslian lewat pengalaman bertahun-tahun. Lima indikator berikut menjadi dasar verifikasi komunitas di LokalVerify.</p></div>
      <div className="grid gap-4 md:grid-cols-2">{ind.map(([t, d, m]) => <div key={t} className={card}><h3 className="font-semibold text-green-800">{t}</h3><p className="mt-2 text-sm">{d}</p><p className="mt-3 rounded-lg bg-coco-50 p-3 text-sm"><b>Metode pemeriksaan:</b> {m}</p></div>)}</div>
      <div className={card}><h3 className="mb-3 font-semibold">Pihak yang dapat mengesahkan</h3>
        <ul className="grid gap-2 sm:grid-cols-2">{[['Petani penyadap nira', 'Mengetahui kualitas nira dan musim sadap.'], ['Produsen berpengalaman', 'Menilai warna, aroma, dan tekstur hasil masakan.'], ['Ketua kelompok / koperasi', 'Mencocokkan produk dengan anggota dan batch.'], ['Sesepuh pengrajin gula', 'Menjaga standar tradisional daerah.']].map(([a, b]) => <li key={a} className="rounded-lg border border-coco-100 p-3"><b className="text-sm">{a}</b><p className="text-sm text-coco-700">{b}</p></li>)}</ul>
        <p className="mt-4 text-sm text-coco-500">Pengesah contoh dalam demo: {VALIDATORS.join('; ')}.</p></div>
    </div>
  )
}

function Chain({ data }) {
  const ok = chainValid(data.chain), last = data.chain[data.chain.length - 1]
  return (
    <div className="space-y-5">
      <H2>Blockchain</H2><LivePanel /><h3 className="font-display text-xl font-bold text-coco-900">Ledger simulasi di browser</h3>
      <div className={card + ' grid gap-4 sm:grid-cols-3'}>
        <div><p className="text-sm text-coco-500">Status jaringan</p><p className="font-semibold text-green-700">Aktif (simulasi lokal)</p></div>
        <div><p className="text-sm text-coco-500">Jumlah blok</p><p className="font-semibold">{data.chain.length}</p></div>
        <div><p className="text-sm text-coco-500">Integritas rantai</p><p className={`font-semibold ${ok ? 'text-green-700' : 'text-red-600'}`}>{ok ? 'Valid, semua hash cocok' : 'Tidak valid'}</p></div>
        <div className="sm:col-span-3"><p className="mb-1 text-sm text-coco-500">Hash blok terakhir</p><Hash h={last.hash} /></div>
      </div>
      <p className="rounded-lg bg-coco-100 p-3 text-sm">Data yang sudah dicatat <b>tidak dapat diedit</b> lewat antarmuka. Tiap blok menyimpan hash blok sebelumnya. Ini simulasi di browser, bukan jaringan blockchain sungguhan.</p>
      <div className="space-y-3">{[...data.chain].reverse().map((b) => (
        <details key={b.hash} className={card + ' !p-4'}>
          <summary className="cursor-pointer font-medium">Blok #{b.index} - {b.type.replace('_', ' ')} <span className="text-sm text-coco-500">({b.productId})</span></summary>
          <dl className="mt-3"><Row k="ID produk" v={b.productId} /><Row k="Nomor batch" v={b.batch} /><Row k="Asal produk" v={b.origin} /><Row k="Produsen" v={b.producer} /><Row k="Waktu produksi" v={b.producedAt} />
            <Row k="Hasil analisis AI" v={b.ai ? `${b.ai.score}% - ${b.ai.level}` : '-'} /><Row k="Verifikasi komunitas" v={b.community ? `${b.community.decision} (${b.community.validator})` : 'Belum ada'} /><Row k="Waktu pencatatan" v={fmt(b.timestamp)} />
            <Row k="Hash sebelumnya" v={<Hash h={b.prevHash} />} /><Row k="Hash transaksi" v={<Hash h={b.hash} />} /></dl>
        </details>))}</div>
    </div>
  )
}


function Dashboard({ data, setData }) {
  const { wallet } = useWallet()
  const [chainStates, setChainStates] = useState({})
  const [loading, setLoading] = useState(true)

  const ps = data.products

  useEffect(() => {
    let active = true

    async function loadDashboard() {
      setLoading(true)

      const results = await Promise.all(
        ps.map(async (p) => {
          try {
            const batch = await chainApi.getBatch(p.id)

            return [
              p.id,
              batch
                ? { kind: 'chain', status: batch.status }
                : { kind: 'missing' }
            ]
          } catch (error) {
            console.error('Gagal membaca blockchain:', p.id, error)
            return [p.id, { kind: 'error' }]
          }
        })
      )

      if (active) {
        setChainStates(Object.fromEntries(results))
        setLoading(false)
      }
    }

    loadDashboard()

    return () => {
      active = false
    }
  }, [data.products])

  const count = (status) =>
    ps.filter(
      (p) =>
        chainStates[p.id]?.kind === 'chain' &&
        chainStates[p.id]?.status === status
    ).length

  const missing = ps.filter(
    (p) => chainStates[p.id]?.kind === 'missing'
  ).length

  const errors = ps.filter(
    (p) => chainStates[p.id]?.kind === 'error'
  ).length

  const ready = !loading && errors === 0
  const number = (n) => ready ? n : '—'

  const S = [
    ['Produk pada daftar lokal', ps.length, 'text-coco-900'],
    ['Terverifikasi blockchain', number(count(2)), 'text-green-700'],
    ['Dalam sengketa', number(count(3)), 'text-red-600'],
    ['Belum tercatat di blockchain', number(missing), 'text-coco-700']
  ]

  const statusLabel = (p) => {
    const result = chainStates[p.id]

    if (loading || !result) return 'Memuat status...'
    if (result.kind === 'error') return 'Blockchain tidak tersedia'
    if (result.kind === 'missing') return 'Belum tercatat di blockchain'

    return chainApi.STATUS[result.status] || 'Status tidak dikenal'
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><H2>Dashboard Admin</H2><p className="text-sm text-coco-700">Kelola seluruh produk dan pantau status blockchain.</p><a className="text-green-700 underline" href="#/wallet">Profil admin</a></div>

        {wallet?.role === 'admin' && (
          <button
            className={btn2}
            onClick={() => {
              if (confirm('Reset semua data ke contoh awal?')) {
                setData(resetData())
              }
            }}
          >
            Reset data demo
          </button>
        )}
      </div>

      {loading && (
        <p className="text-sm text-coco-700">
          Memuat status produk dari blockchain...
        </p>
      )}

      {!loading && errors > 0 && (
        <p role="alert" className="text-sm text-red-600">
          Gagal membaca {errors} produk dari blockchain.
          Periksa koneksi Hardhat Node.
        </p>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {S.map(([label, value, color]) => (
          <div key={label} className={card}>
            <p className={`font-display text-4xl font-bold ${color}`}>
              {value}
            </p>
            <p className="mt-1 text-sm text-coco-700">
              {label}
            </p>
          </div>
        ))}
      </div>

      <div className={card + ' overflow-x-auto'}>
        <h3 className="mb-3 font-semibold">Daftar produk</h3>

        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-coco-100 text-coco-500">
              <th className="py-2">ID</th>
              <th>Produk</th>
              <th>Produsen</th>
              <th>Skor AI</th>
              <th>Status blockchain</th>
            </tr>
          </thead>

          <tbody>
            {ps.map((p) => (
              <tr key={p.id} className="border-b border-coco-50">
                <td className="py-2">
                  <a
                    className="font-mono text-green-700 underline"
                    href={'#/p/' + p.id}
                  >
                    {p.id}
                  </a>
                </td>
                <td>{p.name}</td>
                <td>{p.producer}</td>
                <td>{p.ai.score}%</td>
                <td>{statusLabel(p)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={card}>
        <h3 className="mb-3 font-semibold">Riwayat aktivitas lokal</h3>

        <ul className="max-h-72 space-y-2 overflow-y-auto text-sm">
          {data.log.map((l, i) => (
            <li key={i} className="flex gap-3">
              <span className="w-32 shrink-0 text-coco-500">
                {fmt(l.t)}
              </span>
              <span>{l.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
