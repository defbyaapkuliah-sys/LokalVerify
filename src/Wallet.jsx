
import {
  createContext,
  useContext,
  useEffect,
  useState
} from 'react'

import { connectPhantom } from './phantom'

// Role pengguna
export const ROLES = {
  admin: 'Admin',
  produsen: 'Produsen',
  publik: 'Konsumen'
}

// Hak akses pengguna
const PERM = {
  register: ['produsen'],
  inspect: ['admin'],
  validate: ['admin'],
  dashboard: Object.keys(ROLES),
  manage: ['admin']
}

export const allowed = (role, act) =>
  (PERM[act] || []).includes(role)

export const short = a =>
  a.slice(0, 6) + '…' + a.slice(-4)

const Ctx = createContext(null)

export const useWallet = () => useContext(Ctx)

// API autentikasi
async function api(path, body) {
  const r = await fetch(
    '/api/auth/' + path,
    body === undefined
      ? {}
      : {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(body)
        }
  )

  const d = await r.json()

  if (!r.ok) {
    throw Error(d.error || 'Permintaan gagal')
  }

  return d
}

// Provider login
export function WalletProvider({ children }) {
  const [wallet, setWallet] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    localStorage.removeItem('lokalverify_session_v1')
    localStorage.removeItem('lokalverify_roles_v1')

    api('session')
      .then(d => setWallet(d.wallet))
      .catch(() => {})
      .finally(() => setReady(true))
  }, [])

  const login = async credentials => {
    const d = await api('login', credentials)

    setWallet(d.wallet)
    location.hash = '#/dashboard'
  }

  const logout = async () => {
    try {
      await api('logout', {})
      setWallet(null)
      location.hash = '#/wallet'
    } catch {
      alert('Gagal keluar. Coba lagi.')
    }
  }

  return (
    <Ctx.Provider value={{
      wallet,
      ready,
      login,
      logout
    }}>
      {children}
    </Ctx.Provider>
  )
}

// Style
const card =
  'rounded-xl border border-coco-100 bg-white p-6'

const btn =
  'rounded-lg bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-50'

const inp =
  'w-full rounded-lg border border-coco-200 px-3 py-3'

// Tombol koneksi Phantom
export function PhantomButton() {
  const [address, setAddress] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const connect = async () => {
    try {
      setBusy(true)
      setError('')
      setAddress('')

      const result = await connectPhantom()

      setAddress(result.address)
    } catch (err) {
      setError(
        err.message || 'Gagal menghubungkan Phantom'
      )
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    const provider = window.phantom?.ethereum

    if (!provider?.on) return

    const resetConnection = () => {
      setAddress('')
    }

    provider.on('accountsChanged', resetConnection)
    provider.on('chainChanged', resetConnection)
    provider.on('disconnect', resetConnection)

    return () => {
      provider.removeListener?.(
        'accountsChanged', resetConnection
      )
      provider.removeListener?.(
        'chainChanged', resetConnection
      )
      provider.removeListener?.(
        'disconnect', resetConnection
      )
    }
  }, [])

  return (
    <div className="relative">
      <button
        type="button"
        onClick={connect}
        disabled={busy}
        className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-700 disabled:opacity-50"
      >
        {busy
          ? 'Menghubungkan...'
          : address
          ? 'Phantom: ' + short(address)
          : 'Connect Phantom'}
      </button>

      {error && (
        <p
          role="alert"
          className="mt-1 text-xs text-red-600"
        >
          {error}
        </p>
      )}
    </div>
  )
}

// Tombol navigasi akun
export function WalletButton() {
  const { wallet, logout } = useWallet()

  if (!wallet) {
    return (
      <a className={btn} href="#/wallet">
        Masuk
      </a>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-2">

      {/* Phantom untuk Admin dan Produsen */}
      {['admin', 'produsen'].includes(wallet.role) && (
        <PhantomButton key={wallet.username} />
      )}

      <a
        className="text-sm font-semibold text-green-800"
        href="#/dashboard"
      >
        {ROLES[wallet.role]}
      </a>

      <button
        className="rounded-lg border px-3 py-2 text-sm"
        onClick={logout}
      >
        Keluar
      </button>
    </div>
  )
}

// Pembatasan hak akses
export function Gate({
  act,
  children,
  label,
  quiet
}) {
  const { wallet, ready } = useWallet()

  if (
    ready &&
    wallet &&
    allowed(wallet.role, act)
  ) {
    return children
  }

  if (quiet) return null

  return (
    <div className={card}>
      <h3 className="font-bold">
        {ready
          ? 'Akses dibatasi'
          : 'Memeriksa sesi…'}
      </h3>

      {ready && (
        <>
          <p className="my-3">
            {label} hanya untuk{' '}
            {(PERM[act] || [])
              .map(r => ROLES[r])
              .join(', ')}.
          </p>

          <a
            className="text-green-700 underline"
            href={
              wallet
                ? '#/dashboard'
                : '#/wallet'
            }
          >
            {wallet
              ? 'Kembali ke dashboard'
              : 'Masuk'}
          </a>
        </>
      )}
    </div>
  )
}

// Deskripsi setiap role
const descriptions = {
  admin:
    'Memeriksa dan mengesahkan produk serta mengelola data.',
  produsen:
    'Mendaftarkan produk dan memantau produk sendiri.',
  publik:
    'Melihat katalog, melacak QR dan bertanya tentang produk.'
}

// Halaman login
export function WalletPage() {
  const { wallet, login, ready } = useWallet()

  const [role, setRole] = useState('publik')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)

  if (!ready) {
    return <p>Memeriksa sesi…</p>
  }

  if (wallet) {
    return (
      <div className={card}>
        <h2 className="text-xl font-bold">
          Akun {ROLES[wallet.role]}
        </h2>

        <p className="my-3">
          {wallet.name} · {wallet.username}
        </p>

        {['admin', 'produsen'].includes(wallet.role) && (
          <div className="my-4">
            <PhantomButton />
          </div>
        )}

        <a href="#/dashboard" className={btn}>
          Buka dashboard
        </a>
      </div>
    )
  }

  return (
    <section className="mx-auto max-w-3xl space-y-5">

      <div className="text-center">
        <p className="font-semibold text-green-700">
          LOKALVERIFY
        </p>

        <h1 className="font-display text-3xl font-bold mt-2">
          Masuk ke akun Anda
        </h1>

        <p className="mt-2 text-coco-700">
          Pilih jenis akun dan masukkan kredensial Anda.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {Object.entries(ROLES).map(([r, label]) => (
          <button
            key={r}
            type="button"
            aria-pressed={role === r}
            onClick={() => {
              setRole(r)
              setUsername('')
              setPassword('')
              setError('')
            }}
            className={
              'rounded-xl border p-4 text-left ' +
              (role === r
                ? 'border-green-700 bg-green-50'
                : 'border-coco-100 bg-white')
            }
          >
            <b>{label}</b>

            <p className="mt-2 text-sm text-coco-700">
              {descriptions[r]}
            </p>
          </button>
        ))}
      </div>

      <form
        className={card + ' mx-auto max-w-lg space-y-4'}
        onSubmit={async e => {
          e.preventDefault()

          setBusy(true)
          setError('')

          try {
            await login({
              role,
              username: username.trim(),
              password
            })
          } catch (e) {
            setError(e.message)
          } finally {
            setBusy(false)
          }
        }}
      >
        <h2 className="text-xl font-bold">
          Login {ROLES[role]}
        </h2>

        <label className="block text-sm font-medium">
          Username

          <input
            className={inp + ' mt-1'}
            required
            autoComplete="username"
            value={username}
            onChange={e => setUsername(e.target.value)}
          />
        </label>

        <label className="block text-sm font-medium">
          Password

          <input
            className={inp + ' mt-1'}
            required
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
        </label>

        <label className="flex gap-2 text-sm">
          <input
            type="checkbox"
            checked={show}
            onChange={e => setShow(e.target.checked)}
          />
          Tampilkan password
        </label>

        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          className={btn + ' w-full'}
          disabled={busy}
        >
          {busy
            ? 'Memeriksa…'
            : 'Masuk sebagai ' + ROLES[role]}
        </button>

        <p className="text-xs text-coco-500">
          Masuk menggunakan username dan password.
          Phantom Wallet dapat dihubungkan setelah login
          sebagai Admin atau Produsen.
        </p>
      </form>
    </section>
  )
}
