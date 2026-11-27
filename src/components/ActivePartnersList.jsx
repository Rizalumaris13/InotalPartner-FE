import { useCallback, useEffect, useState } from 'react'
import { listCompaniesApi } from '../api/companies'

const statusStyle = {
  active: 'bg-emerald-50 text-emerald-600 border border-emerald-200',
  'on-hold': 'bg-amber-50 text-amber-600 border border-amber-200',
}

const statusLabel = {
  active: 'Active',
  'on-hold': 'On Hold',
}

// Kartu ini menampilkan data lintas perusahaan; akun company/guest tidak berhak
// melihatnya, jadi kartu tidak dirender sama sekali (bukan menampilkan error 403).
const ACTIVE_PARTNERS_ROLES = ['super_admin', 'admin', 'operator']

const monthYear = (value) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'tanggal tidak diketahui'
  return new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric' }).format(date)
}

const initials = (name) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase() || '??'

export default function ActivePartnersList({ role }) {
  const currentRole = typeof role === 'object' ? role?.name : role
  if (!ACTIVE_PARTNERS_ROLES.includes(currentRole)) return null
  return <ActivePartnersCard />
}

function ActivePartnersCard() {
  const [state, setState] = useState({ status: 'loading', rows: [], message: '' })
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let active = true

    listCompaniesApi()
      .then((rows) => {
        if (!active) return
        // Perusahaan yang sudah punya pengajuan tampil lebih dulu.
        const sorted = [...rows].sort(
          (a, b) =>
            Number(b.status === 'active') - Number(a.status === 'active') ||
            a.company_name.localeCompare(b.company_name, 'id'),
        )
        setState({ status: 'ready', rows: sorted, message: '' })
      })
      .catch((error) => {
        if (!active) return
        const forbidden = error?.response?.status === 403
        setState({
          status: 'error',
          rows: [],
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
  }, [refresh])

  const reload = useCallback(() => {
    setState({ status: 'loading', rows: [], message: '' })
    setRefresh((value) => value + 1)
  }, [])

  const total = state.rows.length

  return (
    <div className="xl:col-span-2 bg-white rounded-2xl border border-sky-100 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-sky-50 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-sky-500 uppercase tracking-widest">Active Partners</p>
          <h2 className="text-base font-bold text-gray-900 mt-0.5">Collaborating Companies</h2>
        </div>
        {state.status === 'ready' && (
          <span className="text-xs bg-sky-50 text-sky-600 border border-sky-200 font-semibold px-2.5 py-1 rounded-full whitespace-nowrap">
            {total} total
          </span>
        )}
      </div>

      {state.status === 'loading' && (
        <div className="divide-y divide-slate-50">
          {[0, 1, 2].map((row) => (
            <div key={row} className="flex items-center gap-3 px-5 py-3.5" aria-hidden="true">
              <div className="w-9 h-9 rounded-xl bg-slate-100 animate-pulse shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-40 rounded bg-slate-100 animate-pulse" />
                <div className="h-2.5 w-24 rounded bg-slate-100 animate-pulse" />
              </div>
            </div>
          ))}
          <span className="sr-only" role="status">Memuat daftar perusahaan...</span>
        </div>
      )}

      {state.status === 'error' && (
        <div role="alert" className="px-5 py-6 text-sm text-red-600">
          <p>{state.message}</p>
          <button
            type="button"
            onClick={reload}
            className="mt-3 inline-flex items-center rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {state.status === 'ready' && total === 0 && (
        <p className="px-5 py-6 text-sm text-gray-500">
          Belum ada perusahaan terdaftar. Daftar ini terisi otomatis saat akun perusahaan
          melengkapi profilnya.
        </p>
      )}

      {state.status === 'ready' && total > 0 && (
        <div className="divide-y divide-slate-50">
          {state.rows.map((company) => (
            <div
              key={company.id}
              className="flex items-center justify-between px-5 py-3.5 hover:bg-sky-50/40 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-white text-xs font-extrabold"
                  style={{ background: `hsl(${(company.id * 53) % 360}, 65%, 55%)` }}
                >
                  {initials(company.company_name)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate">{company.company_name}</p>
                  <p className="text-xs text-gray-400 truncate">
                    Terdaftar sejak {monthYear(company.created_at)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-2">
                <span className="text-xs text-gray-400 hidden sm:block whitespace-nowrap">
                  {company.project_count} proyek · {company.collaboration_count} kolaborasi
                </span>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${statusStyle[company.status]}`}
                >
                  {statusLabel[company.status]}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
