
import { useCallback, useEffect, useState } from 'react'
import { getMyCompanyActivityApi, listCompaniesApi } from '../api/companies'

const statusStyle = {
  active:
    'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800',
  'on-hold':
    'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800',
  completed:
    'bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-800',
}

const statusLabel = {
  active: 'Active',
  'on-hold': 'On Hold',
  completed: 'Completed',
}

// Staf melihat seluruh perusahaan terdaftar;
// akun company melihat ringkasan perusahaannya sendiri.
const STAFF_ROLES = ['super_admin', 'admin', 'operator']

const monthYear = (value) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'tanggal tidak diketahui'

  return new Intl.DateTimeFormat('id-ID', {
    month: 'short',
    year: 'numeric',
  }).format(date)
}

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase() || '??'

function CardShell({ badge, children }) {
  return (
    <div className="xl:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-sky-100 dark:border-slate-800 shadow-sm overflow-hidden transition-colors">
      <div className="px-5 py-4 border-b border-sky-50 dark:border-slate-800 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-sky-500 uppercase tracking-widest">
            Active Partners
          </p>
          <h2 className="text-base font-bold text-gray-900 dark:text-slate-100 mt-0.5">
            Collaborating Companies
          </h2>
        </div>

        {badge !== null && (
          <span className="text-xs bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-800 font-semibold px-2.5 py-1 rounded-full whitespace-nowrap">
            {badge}
          </span>
        )}
      </div>

      {children}
    </div>
  )
}

function LoadingRows() {
  return (
    <div className="divide-y divide-slate-50 dark:divide-slate-800/60">
      {[0, 1, 2].map((row) => (
        <div
          key={row}
          className="flex items-center gap-3 px-5 py-3.5"
          aria-hidden="true"
        >
          <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-40 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />
            <div className="h-2.5 w-24 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />
          </div>
        </div>
      ))}

      <span className="sr-only" role="status">
        Memuat daftar perusahaan...
      </span>
    </div>
  )
}

function ErrorState({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="px-5 py-6 text-sm text-red-600 dark:text-red-400"
    >
      <p>{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 inline-flex items-center rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
      >
        Coba Lagi
      </button>
    </div>
  )
}

function CompanyRow({ company }) {
  return (
    <div className="flex items-center justify-between px-5 py-3.5 hover:bg-sky-50/40 dark:hover:bg-slate-800/50 transition-colors">
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-white text-xs font-extrabold"
          style={{
            background: `hsl(${(company.id * 53) % 360}, 65%, 55%)`,
          }}
        >
          {initials(company.company_name)}
        </div>

        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-800 dark:text-slate-200 truncate">
            {company.company_name}
          </p>
          <p className="text-xs text-gray-400 dark:text-slate-500 truncate">
            Terdaftar sejak {monthYear(company.created_at)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 ml-2">
        <span className="text-xs text-gray-400 dark:text-slate-500 hidden sm:block whitespace-nowrap">
          {company.project_count} proyek · {company.collaboration_count} kolaborasi
        </span>

        <span
          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${
            statusStyle[company.status] || 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
          }`}
        >
          {statusLabel[company.status] || company.status}
        </span>
      </div>
    </div>
  )
}

function useCompanyData(loader) {
  const [state, setState] = useState({
    status: 'loading',
    payload: null,
    message: '',
  })

  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true

    loader()
      .then((payload) => {
        if (!active) return
        setState({ status: 'ready', payload, message: '' })
      })
      .catch((error) => {
        if (!active) return

        const forbidden = error?.response?.status === 403

        setState({
          status: 'error',
          payload: null,
          message: forbidden
            ? 'Daftar perusahaan hanya dapat dilihat oleh admin.'
            : error?.response?.data?.message ||
              error?.message ||
              'Gagal memuat daftar perusahaan.',
        })
      })

    return () => {
      active = false
    }
  }, [loader, refresh])

  const reload = useCallback(() => {
    setState({ status: 'loading', payload: null, message: '' })
    setRefresh((value) => value + 1)
  }, [])

  return { ...state, reload }
}

// Perusahaan yang sudah punya pengajuan tampil lebih dulu,
// lalu diurutkan berdasarkan nama.
const loadStaffList = () =>
  listCompaniesApi().then((rows) =>
    [...rows].sort(
      (a, b) =>
        Number(b.status === 'active') - Number(a.status === 'active') ||
        a.company_name.localeCompare(b.company_name, 'id'),
    ),
  )

const loadOwnCompany = () => getMyCompanyActivityApi()

function StaffCompaniesCard() {
  const { status, payload, message, reload } = useCompanyData(loadStaffList)
  const rows = payload ?? []

  if (status === 'loading') {
    return (
      <CardShell badge={null}>
        <LoadingRows />
      </CardShell>
    )
  }

  if (status === 'error') {
    return (
      <CardShell badge={null}>
        <ErrorState message={message} onRetry={reload} />
      </CardShell>
    )
  }

  if (rows.length === 0) {
    return (
      <CardShell badge="0 total">
        <p className="px-5 py-6 text-sm text-gray-500 dark:text-slate-400">
          Belum ada perusahaan terdaftar. Daftar ini terisi otomatis saat akun perusahaan
          melengkapi profilnya.
        </p>
      </CardShell>
    )
  }

  return (
    <CardShell badge={`${rows.length} total`}>
      <div className="divide-y divide-slate-50 dark:divide-slate-800/60">
        {rows.map((company) => (
          <CompanyRow key={company.id} company={company} />
        ))}
      </div>
    </CardShell>
  )
}

function OwnCompanyCard() {
  const { status, payload, message, reload } = useCompanyData(loadOwnCompany)

  if (status === 'loading') {
    return (
      <CardShell badge={null}>
        <LoadingRows />
      </CardShell>
    )
  }

  if (status === 'error') {
    return (
      <CardShell badge={null}>
        <ErrorState message={message} onRetry={reload} />
      </CardShell>
    )
  }

  if (!payload) {
    return (
      <CardShell badge={null}>
        <p className="px-5 py-6 text-sm text-gray-500 dark:text-slate-400">
          Profil perusahaan belum diisi. Lengkapi lewat menu Input Company agar ringkasan
          ini terisi.
        </p>
      </CardShell>
    )
  }

  return (
    <CardShell badge="Perusahaan Anda">
      <div className="divide-y divide-slate-50 dark:divide-slate-800/60">
        <CompanyRow company={payload} />
      </div>
    </CardShell>
  )
}

export default function ActivePartnersList({ role }) {
  const currentRole = typeof role === 'object' ? role?.name : role

  if (STAFF_ROLES.includes(currentRole)) return <StaffCompaniesCard />
  if (currentRole === 'company') return <OwnCompanyCard />

  return null
}
