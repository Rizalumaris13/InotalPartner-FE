import { useState, useEffect, useCallback } from 'react'
import {
  Search,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  AlertCircle,
  Building2,
  X,
} from 'lucide-react'
import {
  getAdminSubmissionsApi,
  approveAdminSubmissionApi,
  rejectAdminSubmissionApi,
} from '../api/adminSubmissions'
import AdminReviewDialog from '../components/AdminReviewDialog'
import { useFeedback } from '../hooks/useFeedback'
import { SkeletonTable } from '../components/SkeletonLoaders'

const MODULE_OPTIONS = [
  { key: 'all', label: 'All Types' },
  { key: 'companyInternships', label: 'Internship' },
  { key: 'companyInvestments', label: 'Investment' },
  { key: 'companyJobs', label: 'Job Vacancy' },
  { key: 'companyCollaborations', label: 'Collaboration' },
  { key: 'companyProjects', label: 'Project' },
]

const STATUS_OPTIONS = [
  { key: 'pending', label: 'Pending Review' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all', label: 'All Statuses' },
]

const MODULE_LABELS = {
  companyInternships: 'Internship',
  companyInvestments: 'Investment',
  companyJobs: 'Job Vacancy',
  companyCollaborations: 'Collaboration',
  companyProjects: 'Project',
}

const PAGE_SIZE = 10

const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '-'

const StatusBadge = ({ status }) => {
  const styles = {
    pending:
      'text-amber-700 bg-amber-100 dark:bg-amber-950/60 dark:text-amber-400 dark:border dark:border-amber-800',
    approved:
      'text-emerald-700 bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border dark:border-emerald-800',
    rejected:
      'text-rose-700 bg-rose-100 dark:bg-rose-950/60 dark:text-rose-400 dark:border dark:border-rose-800',
  }
  const labels = {
    pending: 'Pending Review',
    approved: 'Approved',
    rejected: 'Rejected',
  }
  return (
    <span
      className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full whitespace-nowrap ${
        styles[status] ||
        'text-gray-700 dark:text-slate-300 bg-gray-100 dark:bg-slate-800'
      }`}
    >
      {labels[status] || status}
    </span>
  )
}

export default function AdminCompanySubmissionsPage() {
  const { notify, confirmAction, feedback } = useFeedback()

  const [moduleFilter, setModuleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('pending')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)

  const [items, setItems] = useState([])
  const [summary, setSummary] = useState({ pending: 0, approved: 0, rejected: 0 })
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    total_pages: 1,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  // Detail modal target
  const [detailTarget, setDetailTarget] = useState(null)

  // Reject modal state
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('')

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(t)
  }, [search])

  const fetchSubmissions = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getAdminSubmissionsApi({
        module: moduleFilter,
        status: statusFilter,
        q: debouncedSearch || undefined,
        page,
        limit: PAGE_SIZE,
      })
      setItems(data.items || [])
      setSummary(data.summary || { pending: 0, approved: 0, rejected: 0 })
      setPagination(
        data.pagination || { page: 1, limit: PAGE_SIZE, total: 0, total_pages: 1 }
      )
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to load company submissions.'
      )
    } finally {
      setLoading(false)
    }
  }, [moduleFilter, statusFilter, debouncedSearch, page])

  useEffect(() => {
    fetchSubmissions()
  }, [fetchSubmissions])

  const handleApprove = async (item) => {
    const confirmed = await confirmAction(
      `Approve "${item.title}" from ${item.company || 'Company'}?`,
      {
        title: 'Approve Submission',
        confirmLabel: 'Yes, Approve',
        danger: false,
      }
    )
    if (!confirmed) return

    setActionLoading(true)
    try {
      await approveAdminSubmissionApi(item.module, item.id)
      notify('Submission approved successfully.')
      await fetchSubmissions()
    } catch (err) {
      notify(
        err.response?.data?.message || 'Failed to approve submission.',
        'error'
      )
    } finally {
      setActionLoading(false)
    }
  }

  const handleRejectSubmit = async (e) => {
    e.preventDefault()
    if (!rejectTarget) return
    const reason = rejectionReason.trim()
    if (!reason) {
      notify('Rejection reason is required.', 'error')
      return
    }

    setActionLoading(true)
    try {
      await rejectAdminSubmissionApi(rejectTarget.module, rejectTarget.id, reason)
      notify('Submission rejected.')
      setRejectTarget(null)
      setRejectionReason('')
      await fetchSubmissions()
    } catch (err) {
      notify(
        err.response?.data?.message || 'Failed to reject submission.',
        'error'
      )
    } finally {
      setActionLoading(false)
    }
  }

  const totalPages = Math.max(1, pagination.total_pages || 1)
  const summaryCards = [
    {
      label: 'Pending Review',
      value: summary.pending ?? 0,
      icon: Clock,
      cls: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50',
    },
    {
      label: 'Approved',
      value: summary.approved ?? 0,
      icon: CheckCircle2,
      cls: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50',
    },
    {
      label: 'Rejected',
      value: summary.rejected ?? 0,
      icon: XCircle,
      cls: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50',
    },
  ]

  return (
    <div className="flex flex-col h-full relative">
      {feedback}

      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-extrabold text-gray-900 dark:text-white tracking-tight">
            Company Submissions
          </h1>
          <p className="text-sm text-gray-400 dark:text-slate-400 mt-0.5">
            Review, approve, or reject submissions sent by partner companies.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchSubmissions}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-slate-800 hover:bg-sky-100 dark:hover:bg-slate-700 rounded-lg transition-colors shrink-0 disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {summaryCards.map(({ label, value, icon: Icon, cls }) => (
          <div
            key={label}
            className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl p-4 shadow-xs flex items-center justify-between"
          >
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-slate-400">
                {label}
              </p>
              <p className="text-2xl font-extrabold text-gray-900 dark:text-white mt-1 tabular-nums">
                {value}
              </p>
            </div>
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${cls}`}
            >
              <Icon size={20} />
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Card */}
      <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 rounded-xl shadow-sm flex-1 flex flex-col overflow-hidden">
        {/* Toolbar: Search, Module Filter, Status Filter */}
        <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative max-w-sm w-full">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
              size={16}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company or submission title..."
              className="w-full pl-9 pr-4 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500 transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={moduleFilter}
              onChange={(e) => {
                setModuleFilter(e.target.value)
                setPage(1)
              }}
              aria-label="Filter by submission type"
              className="px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-gray-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              {MODULE_OPTIONS.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap gap-1.5">
              {STATUS_OPTIONS.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(s.key)
                    setPage(1)
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    statusFilter === s.key
                      ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 border-sky-200 dark:border-sky-800'
                      : 'border-gray-200 dark:border-slate-700 text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-x-auto">
          {loading ? (
            <SkeletonTable rows={5} cols={7} />
          ) : error ? (
            <div className="p-8 text-center">
              <AlertCircle className="mx-auto text-red-500 mb-2" size={28} />
              <p className="text-sm text-red-600 dark:text-red-400 font-medium">
                {error}
              </p>
            </div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center">
              <Building2
                className="mx-auto text-gray-300 dark:text-slate-600 mb-3"
                size={36}
              />
              <p className="text-sm font-semibold text-gray-700 dark:text-slate-200">
                No submissions found
              </p>
              <p className="text-xs text-gray-400 dark:text-slate-500 mt-1">
                Try adjusting your filters or search keyword.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/50 dark:bg-slate-800/60 border-b border-gray-100 dark:border-slate-800">
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                    No.
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                    Company Name
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                    Submission Title
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                    Submitted Date
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
                {items.map((item, idx) => (
                  <tr
                    key={`${item.module}-${item.id}`}
                    className="hover:bg-sky-50/30 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3.5 text-xs text-gray-500 dark:text-slate-400 tabular-nums">
                      {(page - 1) * PAGE_SIZE + idx + 1}
                    </td>
                    <td className="px-4 py-3.5 text-sm font-semibold text-gray-900 dark:text-slate-100 max-w-[180px] truncate">
                      {item.company || '-'}
                    </td>
                    <td className="px-4 py-3.5 text-sm text-gray-800 dark:text-slate-200 max-w-[240px] truncate">
                      {item.title}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="px-2.5 py-0.5 text-[11px] font-medium text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 border border-sky-100 dark:border-sky-800 rounded-full whitespace-nowrap">
                        {MODULE_LABELS[item.module] || item.module_label || item.module}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-gray-500 dark:text-slate-400 whitespace-nowrap">
                      {formatDate(item.submitted_at)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-1 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          setDetailTarget({
                            module: item.module,
                            id: String(item.id),
                          })
                        }
                        className="p-1.5 rounded-lg transition-colors text-gray-400 hover:text-sky-500 dark:hover:text-sky-400 hover:bg-sky-50 dark:hover:bg-slate-800"
                        title="View Details"
                      >
                        <Eye size={16} />
                      </button>

                      {item.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            disabled={actionLoading}
                            onClick={() => handleApprove(item)}
                            className="p-1.5 rounded-lg transition-colors text-gray-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 disabled:opacity-50"
                            title="Approve Submission"
                          >
                            <CheckCircle2 size={16} />
                          </button>
                          <button
                            type="button"
                            disabled={actionLoading}
                            onClick={() => {
                              setRejectTarget(item)
                              setRejectionReason('')
                            }}
                            className="p-1.5 rounded-lg transition-colors text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-50"
                            title="Reject Submission"
                          >
                            <XCircle size={16} />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {!loading && !error && totalPages > 1 && (
          <div className="p-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between bg-gray-50/50 dark:bg-slate-800/50">
            <span className="text-xs text-gray-500 dark:text-slate-400">
              Page{' '}
              <span className="font-semibold text-gray-700 dark:text-slate-200">
                {page}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-gray-700 dark:text-slate-200">
                {totalPages}
              </span>
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-slate-700"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-300 disabled:opacity-40 hover:bg-gray-100 dark:hover:bg-slate-700"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Dialog */}
      {detailTarget && (
        <AdminReviewDialog
          module={detailTarget.module}
          id={detailTarget.id}
          onClose={() => setDetailTarget(null)}
        />
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => !actionLoading && setRejectTarget(null)}
        >
          <form
            onSubmit={handleRejectSubmit}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md p-6 border border-gray-100 dark:border-slate-800 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Reject Submission
              </h3>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setRejectTarget(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-slate-200"
              >
                <X size={16} />
              </button>
            </div>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Provide a rejection reason for{' '}
              <span className="font-semibold text-gray-800 dark:text-slate-200">
                "{rejectTarget.title}"
              </span>
              :
            </p>
            <textarea
              rows={4}
              required
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              disabled={actionLoading}
              placeholder="Write rejection reason..."
              className="w-full px-3.5 py-2.5 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-sm text-gray-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-gray-600 dark:text-slate-300 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50"
              >
                {actionLoading ? 'Rejecting...' : 'Reject Submission'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
