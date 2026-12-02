import { useState, useEffect } from 'react'
import { Clock, RefreshCw, AlertCircle, Building2 } from 'lucide-react'
import PartnerDialog from './PartnerDialog'
import { COMPANY_MENUS } from '../data/companyInputs'
import { formatCompanyValue } from '../utils/companyInputs'
import { getAdminSubmissionDetailApi } from '../api/adminSubmissions'

export default function AdminReviewDialog({
  module,
  submissionId,
  onClose,
}) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const menu = COMPANY_MENUS.find((m) => m.key === module)

  useEffect(() => {
    if (!module || !submissionId) return

    let isMounted = true
    const loadDetail = async () => {
      setLoading(true)
      setError('')
      try {
        const result = await getAdminSubmissionDetailApi(module, submissionId)
        if (isMounted) {
          setData(result)
        }
      } catch (err) {
        if (isMounted) {
          const msg =
            err.response?.data?.message ||
            err.message ||
            'Gagal memuat detail pengajuan untuk review.'
          setError(msg)
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadDetail()

    return () => {
      isMounted = false
    }
  }, [module, submissionId])

  const draft = data || {}
  const status = draft.status || 'pending'

  return (
    <PartnerDialog
      labelledBy="admin-review-title"
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <div className="p-6">
        {loading ? (
          <div className="py-12 text-center space-y-3">
            <RefreshCw className="mx-auto size-8 animate-spin text-sky-600 dark:text-sky-400" />
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Memuat detail pengajuan perusahaan...
            </p>
          </div>
        ) : error ? (
          <div className="py-8 space-y-4">
            <div className="flex items-start gap-3 rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-800 dark:text-red-300">
              <AlertCircle className="size-5 shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
              <div>
                <p className="font-bold text-red-900 dark:text-red-200">Gagal Membuka Pengajuan</p>
                <p className="mt-1 text-xs text-red-700 dark:text-red-300/90">{error}</p>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-gray-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800"
              >
                Tutup
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 dark:bg-sky-950/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                    <Building2 size={12} />
                    Review Pengajuan {menu?.label || 'Company'}
                  </span>
                </div>
                <h2
                  id="admin-review-title"
                  className="break-words text-lg font-extrabold text-gray-900 dark:text-slate-100"
                >
                  {draft.title || 'Pengajuan Tanpa Judul'}
                </h2>
                <p className="mt-1 break-words text-sm font-medium text-gray-600 dark:text-slate-400">
                  {[draft.company, draft.location].filter(Boolean).join(' · ') || 'Perusahaan Mitra'}
                </p>
                {draft.contact_email && (
                  <p className="text-xs text-gray-400 dark:text-slate-500 mt-0.5">
                    Email Kontak: <span className="font-medium text-gray-600 dark:text-slate-300">{draft.contact_email}</span>
                  </p>
                )}
              </div>
              <span
                className={`inline-flex items-center gap-1 shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold border ${
                  status === 'approved'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                    : status === 'rejected'
                    ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800'
                    : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800'
                }`}
              >
                <Clock size={12} aria-hidden="true" />
                {status === 'pending'
                  ? 'Pending Review'
                  : status === 'approved'
                  ? 'Approved'
                  : status === 'rejected'
                  ? 'Rejected'
                  : status}
              </span>
            </div>

            {status === 'rejected' && draft.rejection_reason && (
              <div className="mt-4 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-700 dark:text-rose-300">
                <span className="font-bold">Rejection Reason: </span>
                {draft.rejection_reason}
              </div>
            )}

            <div className="mt-5 max-h-[55vh] space-y-5 overflow-y-auto pr-1">
              {menu?.sections?.map((section) => (
                <div key={section.title}>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-slate-500">
                    {section.title}
                  </h3>
                  <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                    {section.fields.map((field) => {
                      if (field.key === 'title' || field.key === 'company') return null
                      const raw = draft[field.key]
                      const value = raw != null && raw !== '' ? formatCompanyValue(field, String(raw)) : null
                      if (!value) return null
                      return (
                        <div key={field.key} className={field.wide ? 'sm:col-span-2 min-w-0' : 'min-w-0'}>
                          <dt className="text-xs text-gray-500 dark:text-slate-400">{field.label}</dt>
                          <dd className="break-words font-medium text-gray-800 dark:text-slate-200 whitespace-pre-line mt-0.5">
                            {value}
                          </dd>
                        </div>
                      )
                    })}
                  </dl>
                </div>
              ))}
            </div>

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-gray-100 dark:border-slate-800 pt-4">
              <span className="text-xs text-gray-400 dark:text-slate-500">
                Mode Review Khusus Administrator (Read-Only)
              </span>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-gray-200 dark:border-slate-700 px-4 py-2 text-sm font-semibold text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
              >
                Tutup
              </button>
            </div>
          </>
        )}
      </div>
    </PartnerDialog>
  )
}
