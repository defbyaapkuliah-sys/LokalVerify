// ===== Penyimpanan, simulasi AI, dan simulasi Blockchain LokalVerify =====
const KEY = 'lokalverify_v1'
const now = () => new Date().toISOString()
export const fmt = (d) => new Date(d).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })

// Hash simulasi (bukan SHA-256 asli): 4 putaran cyrb53 -> 64 karakter heksadesimal
const c53 = (s, seed) => {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed
  for (let i = 0; i < s.length; i++) { const ch = s.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677) }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0')
}
export const hash = (s) => '0x' + [1, 2, 3, 4].map((i) => c53(s, i * 7919)).join('')
const ZERO = '0x' + '0'.repeat(64)

// ===== Pilihan formulir (skor = kesesuaian dengan ciri gula kelapa asli) =====
export const OPT = {
  color: [['Cokelat keemasan', 100], ['Cokelat kekuningan', 95], ['Cokelat tua', 85], ['Cokelat kemerahan pekat', 55], ['Kuning pucat / hampir putih', 35]],
  aroma: [['Harum khas kelapa & karamel ringan', 100], ['Manis lembut, samar', 75], ['Tidak berbau', 45], ['Sangat manis menyengat / aroma buatan', 30], ['Berbau asam / tengik', 20]],
  texture: [['Padat, mudah dipatahkan, agak lengket', 100], ['Keras & kering', 80], ['Lembek / basah berair', 55], ['Butiran halus mengkilap seperti kristal', 35], ['Sangat seragam & licin', 40]],
  shape: [['Cetakan tempurung (setengah bola)', 100], ['Cetakan bambu (silinder)', 95], ['Balok / kotak', 85], ['Serbuk / butiran', 80], ['Tidak beraturan', 60]],
  method: [['Tradisional: nira disadap & dimasak murni', 100], ['Semi-modern: nira murni, alat modern', 90], ['Ditambah gula pasir / pemanis', 20], ['Ditambah pewarna / pengawet', 15], ['Tidak diketahui', 50]],
}
const sc = (k, v) => (OPT[k].find((o) => o[0] === v) || [0, 50])[1]

export async function readImage(file) {
  const src = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file) })
  const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src })
  const s = Math.min(1, 320 / Math.max(im.width, im.height))
  const cv = document.createElement('canvas'); cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s)
  const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0, cv.width, cv.height)
  const d = cx.getImageData(0, 0, cv.width, cv.height).data
  let r = 0, g = 0, b = 0, n = 0
  for (let i = 0; i < d.length; i += 16) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++ }
  return { url: cv.toDataURL('image/jpeg', 0.7), rgb: [r / n, g / n, b / n].map(Math.round) }
}

function photoScore(img) {
  if (!img) return [50, 'Foto tidak diunggah, sehingga analisis visual tidak dapat dilakukan.']
  const [r, g, b] = img.rgb, br = (r + g + b) / 3, sat = Math.max(r, g, b) - Math.min(r, g, b)
  if (br > 195 && sat < 45) return [30, 'Warna foto sangat terang/pucat, menyerupai gula pasir atau campuran gula putih.']
  if (r - g > 75 && g - b < 40) return [50, 'Warna foto merah pekat; dapat menandakan pewarna atau karamelisasi berlebihan.']
  if (r >= g && g >= b && sat >= 25 && br >= 70 && br <= 195) return [100, 'Warna foto berada pada rentang cokelat khas gula kelapa.']
  return [65, 'Warna foto di luar rentang umum gula kelapa; periksa pencahayaan foto.']
}

// SIMULASI berbasis aturan (rule-based). Bukan model AI yang dilatih.
export function analyze(f, img) {
  const [ps, photoNote] = photoScore(img)
  const parts = [['Warna', sc('color', f.color), 0.2], ['Aroma', sc('aroma', f.aroma), 0.2], ['Tekstur', sc('texture', f.texture), 0.15],
    ['Bentuk', sc('shape', f.shape), 0.1], ['Metode produksi', sc('method', f.method), 0.2], ['Foto produk', ps, 0.15]]
  const score = Math.round(parts.reduce((a, p) => a + p[1] * p[2], 0))
  const low = parts.filter((p) => p[1] <= 45).map((p) => p[0])
  const mix = sc('method', f.method) <= 20 || low.length >= 2 ? 'Tinggi' : low.length === 1 ? 'Sedang' : 'Rendah'
  const level = score >= 85 ? 'Sangat Sesuai' : score >= 70 ? 'Sesuai' : score >= 55 ? 'Kurang Sesuai' : 'Tidak Sesuai'
  const indication = score >= 80 && mix === 'Rendah' ? 'Indikasi kuat gula kelapa asli'
    : score >= 60 && mix !== 'Tinggi' ? 'Kemungkinan asli, perlu konfirmasi komunitas' : 'Indikasi pencampuran bahan / tidak murni'
  const recs = ['Minta verifikasi petani atau produsen berpengalaman (pengetahuan lokal).']
  if (low.includes('Warna') || low.includes('Foto produk')) recs.push('Bandingkan warna dengan sampel pembanding dari produsen yang sama; foto ulang di cahaya alami.')
  if (low.includes('Aroma')) recs.push('Cium kembali aroma setelah gula dipecah; gula kelapa asli berbau karamel-kelapa lembut.')
  if (low.includes('Tekstur')) recs.push('Patahkan sampel dan amati bagian dalamnya; tekstur kristal seragam perlu dicurigai.')
  if (low.includes('Metode produksi') || mix !== 'Rendah') recs.push('Telusuri proses produksi: kunjungi tempat produksi dan minta catatan penyadapan nira.')
  if (mix !== 'Rendah') recs.push('Lakukan uji laboratorium kadar sukrosa dan zat tambahan sebagai konfirmasi.')
  return { score, level, indication, mix, factors: parts.map(([label, s]) => ({ label, score: s })), photoNote, recs, simulated: true, at: now() }
}

export const statusOf = (p) => {
  const d = p.community?.decision
  if (d === 'Tidak Sesuai' || d === 'Perlu Uji Lanjut' || p.ai.score < 55) return 'Perlu Pemeriksaan'
  if (d === 'Sesuai' && p.ai.score >= 70) return 'Terverifikasi'
  return 'Menunggu Verifikasi'
}

// ===== Blockchain simulasi =====
const mk = (chain, type, p, community, sender, inspection) => {
  const b = { index: chain.length, sender: sender || 'sistem', type, productId: p ? p.id : '-', batch: p?.batch || '-', origin: p?.origin || '-', producer: p?.producer || 'LokalVerify',
    producedAt: p?.producedAt || '-', ai: p ? { score: p.ai.score, level: p.ai.level } : null, community: community || null,
    ...(inspection ? { inspection } : {}), timestamp: now(), prevHash: chain.length ? chain[chain.length - 1].hash : ZERO }
  b.hash = hash(JSON.stringify(b)); return b
}
export const chainValid = (chain) => chain.every((b, i) => { const { hash: h, ...r } = b; return hash(JSON.stringify(r)) === h && b.prevHash === (i ? chain[i - 1].hash : ZERO) })

const genId = () => 'LV-' + Math.random().toString(36).slice(2, 8).toUpperCase()
const log = (text) => ({ t: now(), text })

export function register(d, f, img, ai, sender) {
  const p = { id: genId(), ...f, img: img?.url || null, ai, community: null, createdAt: now() }
  const blk = mk(d.chain, 'REGISTRASI', p, null, sender)
  return { ...d, products: [p, ...d.products], chain: [...d.chain, blk], log: [log(`Produk "${p.name}" (${p.id}) didaftarkan oleh ${p.producer}`), ...d.log] }
}
export function addInspection(d, id, i, sender) {
  const inspection = { ...i, at: now() }
  const products = d.products.map((p) => (p.id === id ? { ...p, inspection } : p))
  const p = products.find((x) => x.id === id)
  return { ...d, products, chain: [...d.chain, mk(d.chain, 'PEMERIKSAAN', p, p.community, sender, { moisture: inspection.moisture, inspector: inspection.inspector, color: inspection.color, aroma: inspection.aroma, texture: inspection.texture, shape: inspection.shape })],
    log: [log(`${i.inspector} mencatat pemeriksaan lapangan untuk ${id} (kadar air ${i.moisture}%)`), ...d.log] }
}
export function verifyCommunity(d, id, v, sender) {
  if (sender && d.chain.some((b) => b.type === 'VERIFIKASI_KOMUNITAS' && b.productId === id && b.sender === sender)) throw new Error('Wallet ini sudah memberi keputusan untuk produk ini.')
  const community = { ...v, at: now() }
  const products = d.products.map((p) => (p.id === id ? { ...p, community } : p))
  const p = products.find((x) => x.id === id)
  return { ...d, products, chain: [...d.chain, mk(d.chain, 'VERIFIKASI_KOMUNITAS', p, community, sender)],
    log: [log(`${v.validator} memberi keputusan "${v.decision}" untuk ${id}`), ...d.log] }
}

// ===== Data contoh =====
const SEED = [
  [{ name: 'Gula Kelapa Cetak Tempurung', producer: 'Pak Sutarno', origin: 'Banyumas, Jawa Tengah', batch: 'BMS-2026-001', producedAt: '2026-10-12', color: 'Cokelat keemasan', aroma: 'Harum khas kelapa & karamel ringan', texture: 'Padat, mudah dipatahkan, agak lengket', shape: 'Cetakan tempurung (setengah bola)', method: 'Tradisional: nira disadap & dimasak murni' }, 'Sesuai', 'Pak Darmo (Petani Penyadap, 30 th)'],
  [{ name: 'Gula Semut Kelapa', producer: 'KUB Manis Lestari', origin: 'Kulon Progo, DIY', batch: 'KLP-2026-014', producedAt: '2026-10-20', color: 'Cokelat kekuningan', aroma: 'Manis lembut, samar', texture: 'Keras & kering', shape: 'Serbuk / butiran', method: 'Semi-modern: nira murni, alat modern' }, 'Sesuai', 'Bu Wati (Ketua Kelompok Produsen)'],
  [{ name: 'Gula Kelapa Bambu', producer: 'Bu Sri Rahayu', origin: 'Purworejo, Jawa Tengah', batch: 'PWR-2026-007', producedAt: '2026-10-28', color: 'Cokelat tua', aroma: 'Harum khas kelapa & karamel ringan', texture: 'Padat, mudah dipatahkan, agak lengket', shape: 'Cetakan bambu (silinder)', method: 'Tradisional: nira disadap & dimasak murni' }, null],
  [{ name: 'Gula Kelapa Kemasan Pasar', producer: 'UD Manis Jaya', origin: 'Cilacap, Jawa Tengah', batch: 'CLP-2026-033', producedAt: '2026-10-30', color: 'Kuning pucat / hampir putih', aroma: 'Sangat manis menyengat / aroma buatan', texture: 'Butiran halus mengkilap seperti kristal', shape: 'Tidak beraturan', method: 'Ditambah gula pasir / pemanis' }, 'Tidak Sesuai', 'Pak Darmo (Petani Penyadap, 30 th)'],
]
function seed() {
  let d = { products: [], chain: [mk([], 'GENESIS', null, null)], log: [log('Sistem LokalVerify diinisialisasi dengan data contoh')] }
  SEED.forEach(([f, dec, who]) => {
    d = register(d, f, null, analyze(f, null))
    if (dec) d = verifyCommunity(d, d.products[0].id, { validator: who, decision: dec, checks: ['Warna', 'Aroma', 'Tekstur', 'Proses pengolahan', 'Asal bahan baku'], note: 'Data contoh demonstrasi.' })
  })
  return d
}
export function load() { try { const r = localStorage.getItem(KEY); if (r) return JSON.parse(r) } catch (e) {} const d = seed(); save(d); return d }
export function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)) } catch (e) { console.warn('Penyimpanan penuh', e) } }
export const resetData = () => { const d = seed(); save(d); return d }

// ===== Tautan QR (data ringkas ikut dalam URL agar bisa dibuka di perangkat lain) =====
const enc = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const TC = { REGISTRASI: 'R', VERIFIKASI_KOMUNITAS: 'V', PEMERIKSAAN: 'P', GENESIS: 'G' }
const TN = Object.fromEntries(Object.entries(TC).map(([k, v]) => [v, k]))
const decRaw = (s) => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))))
// Payload QR dibuat RINGKAS (kode QR kecil = mudah dipindai). Isi lengkap tetap ada di aplikasi.
export function dec(s) {
  const o = decRaw(s), mix = o.x, score = o.s
  const indication = score >= 80 && mix === 'Rendah' ? 'Indikasi kuat gula kelapa asli' : score >= 60 && mix !== 'Tinggi' ? 'Kemungkinan asli, perlu konfirmasi komunitas' : 'Indikasi pencampuran bahan / tidak murni'
  const level = score >= 85 ? 'Sangat Sesuai' : score >= 70 ? 'Sesuai' : score >= 55 ? 'Kurang Sesuai' : 'Tidak Sesuai'
  return { p: { id: o.i, name: o.n, producer: o.r, origin: o.o, batch: o.b, producedAt: o.t, method: '-', ai: { score, level, indication, mix },
    community: o.c ? { decision: o.c[0], validator: o.c[1] } : null, inspection: o.m != null ? { moisture: o.m, inspector: 'pemeriksa lapangan' } : null },
    b: o.k.map((k) => ({ index: k[0], type: TN[k[1]] || 'BLOK', timestamp: parseInt(k[2], 36) * 1000, hash: '0x' + k[3] })) }
}
export function scanUrl(p, blocks) {
  const o = { i: p.id, n: p.name, r: p.producer, o: p.origin, b: p.batch, t: p.producedAt, s: p.ai.score, x: p.ai.mix,
    c: p.community ? [p.community.decision, p.community.validator] : null, m: p.inspection ? p.inspection.moisture : null,
    k: blocks.map((b) => [b.index, TC[b.type] || 'B', Math.floor(new Date(b.timestamp).getTime() / 1000).toString(36), b.hash.slice(2, 14)]) }
  return `${location.origin}${location.pathname}#/s/${enc(o)}`
}
