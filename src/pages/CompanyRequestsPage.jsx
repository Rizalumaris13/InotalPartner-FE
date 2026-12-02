import { useEffect, useRef, useState } from 'react'
import { Inbox, Info, RefreshCw } from 'lucide-react'
import { listIncomingCompanyRequestsApi } from '../api/companyRequests'
import { COMPANY_REQUESTS_NAV } from '../data/companyRequests'

const dateFormatter = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' })

function RequestRow({ request }) {
  const { title, company, message, createdAt, type } = request
  const receivedAt = Date.parse(createdAt)

  return (
    <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <span className="inline-flex rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800">
          {type}
        </span>
        <h3 className="mt-2 wrap-anywhere text-sm font-bold text-gray-900">{title || 'Judul tidak tersedia'}</h3>
        <p className="mt-1 wrap-anywhere text-sm text-gray-600">{company || 'Nama perusahaan tidak tersedia'}</p>
        {message && <p className="mt-1 wrap-anywhere text-xs text-gray-600">{message}</p>}
      </div>
      {Number.isFinite(receivedAt) && (
        <time dateTime={createdAt} className="shrink-0 text-xs text-gray-600 sm:pt-1">
          {dateFormatter.format(receivedAt)}
        </time>
      )}
    </li>
  )
}

function CompanyRequestsInbox() {
  const [version, setVersion] = useState(0)
  const [response, setResponse] = useState(null)
  const headingRef = useRef(null)
  const loading = response?.version !== version
  const reload = () => setVersion((current) => current + 1)

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    listIncomingCompanyRequestsApi({ signal: controller.signal })
      .then((items) => {
        if (!controller.signal.aborted) setResponse({ version, items })
      })
      .catch(() => {
        if (!controller.signal.aborted) setResponse({ version, error: true })
      })
    return () => controller.abort()
  }, [version])

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-sky-700">Perusahaan</p>
          <h1 ref={headingRef} tabIndex={-1} className="mt-1 text-xl font-extrabold text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600">
            {COMPANY_REQUESTS_NAV.label}
          </h1>
          <p className="mt-1 text-sm text-gray-600">Ringkasan pengajuan Proyek dan Kolaborasi dari perusahaan.</p>
        </div>
        <button
          type="button"
          onClick={reload}
          disabled={loading}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-sky-200 bg-white px-3.5 text-sm font-semibold text-sky-800 enabled:hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 disabled:opacity-50"
        >
          <RefreshCw size={16} aria-hidden="true" /> Muat ulang
        </button>
      </header>

      <div className="flex items-start gap-2.5 rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-900">
        <Info size={17} aria-hidden="true" className="mt-0.5 shrink-0" />
        <p>Daftar ini berasal dari notifikasi akun Anda. Aksi Setujui dan Tolak belum tersedia.</p>
      </div>

      <section aria-labelledby="company-requests-list" className="rounded-2xl border border-sky-100 bg-white shadow-sm">
        <h2 id="company-requests-list" className="border-b border-sky-100 px-5 py-3.5 text-sm font-bold text-gray-900">
          Daftar pengajuan
        </h2>
        {loading ? (
          <p role="status" className="p-5 text-sm text-gray-600">Memuat pengajuan…</p>
        ) : response.error ? (
          <p role="alert" className="p-5 text-sm text-red-700">Gagal memuat pengajuan. Tekan Muat ulang untuk mencoba lagi.</p>
        ) : response.items.length === 0 ? (
          <div role="status" className="flex flex-col items-center gap-2 px-5 py-10 text-center text-sm text-gray-600">
            <Inbox size={22} aria-hidden="true" className="text-sky-700" />
            Belum ada pengajuan di notifikasi akun Anda.
          </div>
        ) : (
          <ul role="list" aria-labelledby="company-requests-list" className="divide-y divide-sky-100">
            {response.items.map((request) => <RequestRow key={request.id} request={request} />)}
          </ul>
        )}
      </section>
    </div>
  )
}

export default function CompanyRequestsPage({ role }) {
  const roleName = typeof role === 'object' ? role?.name : role
  if (!COMPANY_REQUESTS_NAV.roles.includes(roleName)) {
    return <p className="rounded-2xl border border-sky-100 bg-white p-5 text-sm text-gray-600">Menu ini hanya tersedia untuk Admin dan Super Admin.</p>
  }
  return <CompanyRequestsInbox />
}
