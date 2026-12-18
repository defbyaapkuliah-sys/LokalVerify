// Koneksi ke kontrak GulaTrace (blockchain lokal Hardhat). Hanya HASH yang dikirim ke blockchain.
import { ethers } from 'ethers'
import cfg from './chain-config.json'

const ABI = [
  'function roles(address) view returns (uint8)',
  'function threshold() view returns (uint8)',
  'function registerBatch(string id, bytes32 provenanceHash, bytes32 docHash, uint64 producedAt)',
  'function recordInspection(string id, bytes32 inspectionHash)',
  'function validateBatch(string id, bool approve, bytes32 noteHash)',
  'function recordDistribution(string id, bytes32 stepHash)',
  'function raiseDispute(string id)',
  'function resolveDispute(string id, bool approved)',
  'function getBatch(string id) view returns (address producer, bytes32 provenanceHash, bytes32 docHash, bytes32 inspectionHash, uint64 producedAt, uint8 status, uint8 approvals, uint8 rejections, bool exists)',
  'event RoleSet(address indexed account, uint8 role)',
  'event BatchRegistered(string id, address indexed by, bytes32 provenanceHash, bytes32 docHash, uint64 producedAt)',
  'event InspectionRecorded(string id, address indexed by, bytes32 inspectionHash)',
  'event ValidationRecorded(string id, address indexed validator, bool approve, bytes32 noteHash)',
  'event DistributionRecorded(string id, address indexed by, bytes32 stepHash)',
  'event DisputeRaised(string id, address indexed by)',
  'event DisputeResolved(string id, address indexed by, bool approved)',
  'event StatusChanged(string id, uint8 status)',
]
export const ROLE = ['publik', 'produsen', 'pemeriksa', 'validator', 'admin']
export const STATUS = ['Terdaftar', 'Diperiksa', 'Terverifikasi', 'Dalam sengketa', 'Ditolak']
export const available = () => !!cfg.address
export const h = (s) => ethers.id(typeof s === 'string' ? s : JSON.stringify(s))
export const errMsg = (e) => e?.reason || e?.revert?.args?.[0] || (/ECONNREFUSED|fetch|network|Failed/i.test(e?.message || '') ? 'Node Hardhat tidak aktif. Jalankan "npx hardhat node" di folder blockchain.' : e?.shortMessage || e?.message || 'Kesalahan blockchain')

let _p
const provider = () => (_p ||= new ethers.JsonRpcProvider(cfg.rpc))
const read = () => new ethers.Contract(cfg.address, ABI, provider())
const write = async (addr) => new ethers.Contract(cfg.address, ABI, await provider().getSigner(addr)) // akun node yang sudah terbuka, tanpa private key di aplikasi

export const accounts = async () => (await provider().listAccounts()).map((s) => s.address)
export const roleOf = async (a) => Number(await read().roles(a))
export const getBatch = async (id) => { const r = await read().getBatch(id); return r.exists ? { status: Number(r.status), approvals: Number(r.approvals), rejections: Number(r.rejections), provenanceHash: r.provenanceHash, inspectionHash: r.inspectionHash } : null }
const send = async (p) => { const tx = await p; const rc = await tx.wait(); return rc.hash }

export const provenanceHash = (p) => h({ id: p.id, name: p.name, producer: p.producer, origin: p.origin, batch: p.batch, producedAt: p.producedAt })
export async function registerBatch(addr, p) {
  const c = await write(addr)
  return send(c.registerBatch(p.id, provenanceHash(p), h(p.batch + '|' + p.origin), Math.min(Math.floor(new Date(p.producedAt + 'T00:00:00Z').getTime() / 1000), Math.floor(Date.now() / 1000) - 60)))
}
export async function recordInspection(addr, id, i) { return send((await write(addr)).recordInspection(id, h({ ...i, id }))) }
export async function validate(addr, id, v) { return send((await write(addr)).validateBatch(id, v.decision === 'Sesuai', h(v.note || ''))) }

export async function resolveDispute(addr, id, approved) {
  const contract = await write(addr);

  const batch = await getBatch(id);

  if (!batch) {
    throw new Error("Produk tidak ditemukan di blockchain.");
  }

  if (batch.status !== 3) {
    throw new Error("Produk tidak dalam status sengketa.");
  }

  const txHash = await send(
    contract.resolveDispute(id, approved)
  );

  const updatedBatch = await getBatch(id);

  return {
    txHash,
    batch: updatedBatch
  };
}


export async function events() {
  const c = read(), logs = await provider().getLogs({ address: cfg.address, fromBlock: 0 })
  return logs.map((l) => { try { const e = c.interface.parseLog(l); return { name: e.name, args: e.args, tx: l.transactionHash, block: l.blockNumber } } catch { return null } }).filter(Boolean).reverse()
}
export const contractAddress = cfg.address
