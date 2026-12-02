import { useState, useEffect } from 'react'
import { Eye, LayoutList, Pencil, Plus, Search, Trash2, Clock, Send } from 'lucide-react'
import CompanyIcon from './CompanyIcon'
import PartnerDialog from './PartnerDialog'
import { formatCompanyValue } from '../utils/companyInputs'

function StatusBadge({ status }) {
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/60 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
        <Clock size={12} aria-hidden="true" />
        Menunggu Persetujuan
      </span>
    )
  }
  if (status === 'approved') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
        Disetujui
      </span>
    )
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 dark:bg-rose-950/60 px-2.5 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800">
        Ditolak
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
      Draft
    </span>
  )
}

function OpportunityRow({ entry, menu, factFields, onEdit, onOpen, onRequestDelete, onRequestSubmit }) {
  const { draft, status = 'draft' } = entry
  const isLocked = status !== 'draft'
  const rejectionReason = (entry.rejection_reason || draft.rejection_reason || '').trim()
  const isSupportedModule = ['companyCollaborations', 'companyProjects', 'companyInvestments', 'companyJobs', 'companyInternships'].includes(menu.key)

  return (
    <tr className="align-top hover:bg-sky-50/30 dark:hover:bg-slate-800/40">
      <th scope="row" className="px-5 py-4 text-left font-semibold text-gray-900 dark:text-slate-100">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400">
            <CompanyIcon kind={menu.icon} size={18} />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="break-words">{draft.title || menu.previewTitle}</p>
              {isSupportedModule && <StatusBadge status={status} />}
            </div>
            <p className="mt-1 break-words text-xs font-normal text-gray-500 dark:text-slate-400">
              {[draft.company, draft.location].filter(Boolean).join(' · ') || 'Perusahaan belum diisi'}
            </p>
            {status === 'pending' && (
              <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-400 flex items-center gap-1 font-normal">
                <Clock size={12} className="shrink-0" />
                Sedang menunggu pemeriksaan Admin. Pengajuan terkunci dari pengubahan.
              </p>
            )}
            {status === 'rejected' && rejectionReason && (
              <p className="mt-1.5 rounded-lg border border-rose-200 dark:border-rose-800/80 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1.5 text-[11px] font-normal text-rose-700 dark:text-rose-300 break-words">
                <span className="font-semibold">Alasan Penolakan:</span> {rejectionReason}
              </p>
            )}
          </div>
        </div>
      </th>
      <td className="px-5 py-4">
        <dl className="grid gap-1 text-xs text-gray-600 dark:text-slate-400">
          {factFields.map((field) => (
            <div key={field.key} className="flex min-w-0 flex-wrap gap-x-1.5">
              <dt className="text-gray-500 dark:text-slate-400">{field.label}:</dt>
              <dd className="min-w-0 break-words font-semibold text-gray-700 dark:text-slate-200">
                {formatCompanyValue(field, draft[field.key] || '')}
              </dd>
            </div>
          ))}
        </dl>
      </td>
      <td className="px-5 py-4">
        <div className="flex justify-end items-center gap-1">
          {isSupportedModule && !isLocked && onRequestSubmit && (
            <button
              type="button"
              aria-label={`Kirim pengajuan ${draft.title || menu.label}`}
              onClick={() => onRequestSubmit(entry)}
              title="Kirim pengajuan ke Admin"
              className="rounded-lg p-2.5 text-amber-600 dark:text-amber-400 transition hover:bg-amber-50 dark:hover:bg-amber-950/40"
            >
              <Send size={16} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            aria-label={isPending ? `Lihat ${draft.title || menu.label}` : `Edit ${draft.title || menu.label}`}
            onClick={() => (isLocked && onOpen ? onOpen(entry) : onEdit(entry.id))}
            title={isLocked ? 'Lihat Detail (Read-Only)' : 'Edit Pengajuan'}
            className="rounded-lg p-2.5 text-sky-600 dark:text-sky-400 transition hover:bg-sky-50 dark:hover:bg-slate-800"
          >
            {isLocked ? <Eye size={16} aria-hidden="true" /> : <Pencil size={16} aria-hidden="true" />}
          </button>
          {!isLocked && (
            <button
              type="button"
              aria-label={`Hapus ${draft.title || menu.label}`}
              onClick={() => onRequestDelete(entry)}
              title="Hapus Draf"
              className="rounded-lg p-2.5 text-red-500 dark:text-red-400 transition hover:bg-red-50 dark:hover:bg-red-950/40"
            >
              <Trash2 size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </td>
    </tr>
  )
}

function ProjectCard({ entry, menu, onOpen, onRequestSubmit, submitting = false }) {
  const { draft, status = 'draft' } = entry
  const isLocked = status !== 'draft'
  const isPending = status === 'pending'
  const locked = isLocked || submitting
  const open = () => onOpen(entry)

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={open}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          open()
        }
      }}
      aria-label={`Lihat detail ${draft.title || menu.previewTitle}`}
      className="group cursor-pointer rounded-2xl border border-sky-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-left shadow-sm transition hover:border-sky-300 dark:hover:border-sky-700 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
    >
      <p className="break-words text-sm font-bold text-gray-900 dark:text-white">{draft.title || menu.previewTitle}</p>
      <p className="mt-1 break-words text-xs text-gray-500">
        {draft.company || 'Perusahaan belum diisi'}
      </p>
      <div className="mt-4 flex items-center justify-between gap-2">
        {isPending ? (
          <StatusBadge status={status} />
        ) : (
          <span className="text-[11px] font-medium text-gray-400">Draf</span>
        )}
        <button
          type="button"
          disabled={locked}
          aria-disabled={locked}
          aria-label={
            isPending
              ? `Pengajuan ${draft.title || menu.label} sudah dikirim`
              : `Kirim pengajuan ${draft.title || menu.label}`
          }
          title={isPending ? 'Sudah dikirim, menunggu pemeriksaan Admin' : 'Kirim pengajuan ke Admin'}
          onClick={(event) => {
            event.stopPropagation()
            if (locked) return
            onRequestSubmit(entry)
          }}
          className={
            locked
              ? 'inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg bg-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-500'
              : 'inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700'
          }
        >
          <Send size={13} aria-hidden="true" className="dark:text-amber-200" />
          {submitting && !isLocked ? 'Mengirim...' : 'Kirim'}
        </button>
      </div>
    </div>
  )
}

function ProjectDetailDialog({ entry, menu, onClose, onEdit, onRequestDelete }) {
  const { draft, status = 'draft' } = entry
  const isLocked = status !== 'draft'
  const rejectionReason = (entry.rejection_reason || draft.rejection_reason || '').trim()

  return (
    <PartnerDialog
      labelledBy="project-detail-title"
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-sky-600 dark:text-sky-400">
              Detail {menu.label}
            </p>
            <h2 id="project-detail-title" className="break-words text-lg font-extrabold text-gray-900 dark:text-slate-100">
              {draft.title || menu.previewTitle}
            </h2>
            <p className="mt-1 break-words text-sm text-gray-500 dark:text-slate-400">
              {draft.company || 'Perusahaan belum diisi'}
            </p>
          </div>
          <StatusBadge status={status} />
        </div>

        <div className="mt-5 max-h-[55vh] space-y-5 overflow-y-auto pr-1">
          {menu.sections.map((section) => (
            <div key={section.title}>
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-slate-500">
                {section.title}
              </h3>
              <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                {section.fields.map((field) => {
                  // Judul dan perusahaan sudah tampil di header dialog, jangan diulang.
                  if (field.key === 'title' || field.key === 'company') return null
                  const value = formatCompanyValue(field, draft[field.key] || '')
                  if (!value) return null
                  return (
                    <div key={field.key} className="min-w-0">
                      <dt className="text-xs text-gray-500 dark:text-slate-400">{field.label}</dt>
                      <dd className="break-words font-medium text-gray-800 dark:text-slate-200">{value}</dd>
                    </div>
                  )
                })}
              </dl>
            </div>
          ))}
        </div>

        {status === 'pending' && (
          <p className="mt-4 rounded-xl border border-amber-200 dark:border-amber-800/80 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-800 dark:text-amber-300">
            Pengajuan sedang menunggu pemeriksaan Admin, jadi belum bisa diubah atau dihapus.
          </p>
        )}

        {status === 'rejected' && rejectionReason && (
          <div className="mt-4 rounded-xl border border-rose-200 dark:border-rose-800/80 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-800 dark:text-rose-300 break-words">
            <span className="font-bold">Alasan Penolakan: </span>
            {rejectionReason}
          </div>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-gray-200 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800"
          >
            Tutup
          </button>
          {!isLocked && (
            <>
              <button
                type="button"
                onClick={() => {
                  onRequestDelete(entry)
                  onClose()
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-sm font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/60"
              >
                <Trash2 size={15} aria-hidden="true" />
                Hapus
              </button>
              <button
                type="button"
                onClick={() => {
                  onEdit(entry.id)
                  onClose()
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
              >
                <Pencil size={15} aria-hidden="true" />
                Edit
              </button>
            </>
          )}
        </div>
      </div>
    </PartnerDialog>
  )
}

export default function CompanyOpportunityList({
  menu,
  entries,
  notice,
  loading = false,
  error = '',
  onAdd,
  onEdit,
  onDelete,
  onSubmit,
  submitting = false,
  initialDetailId = null,
}) {
  const [search, setSearch] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [submitTarget, setSubmitTarget] = useState(null)
  const [detailTarget, setDetailTarget] = useState(null)

  // Otomatis buka dialog detail jika initialDetailId cocok dengan salah satu entry
  useEffect(() => {
    if (initialDetailId && entries?.length > 0) {
      const target = entries.find((e) => String(e.id) === String(initialDetailId))
      if (target) {
        setDetailTarget(target)
      }
    }
  }, [initialDetailId, entries])
  const isProjectModule = menu.key === 'companyProjects'
  const keyword = search.trim().toLowerCase()
  const fields = menu.sections.flatMap((section) => section.fields)
  const factFields = menu.previewFacts
    .map((key) => fields.find((field) => field.key === key))
    .filter(Boolean)
  const filtered = entries.filter(({ draft }) =>
    [draft.title, draft.company, draft.location]
      .filter(Boolean)
      .some((value) => value.toLowerCase().includes(keyword)),
  )

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-sky-600 dark:text-sky-400">
            Peluang perusahaan
          </p>
          <h1 className="text-xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            {menu.label}
          </h1>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-gray-500 dark:text-slate-400">
            {menu.description}
          </p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 cursor-pointer"
        >
          <Plus size={16} aria-hidden="true" />
          Tambah
        </button>
      </div>

      {!['companyCollaborations', 'companyProjects', 'companyInvestments', 'companyJobs', 'companyInternships'].includes(menu.key) && (
        <div className="flex items-start gap-3 rounded-xl border border-sky-100 dark:border-sky-900/50 bg-sky-50/60 dark:bg-sky-950/40 px-4 py-3 text-xs leading-relaxed text-sky-800 dark:text-sky-300">
          <Eye size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p>
            Tahap tampilan: daftar dan form belum terhubung ke backend. Draf hanya
            tersimpan di halaman ini dan hilang saat dimuat ulang.
          </p>
        </div>
      )}

      {notice && (
        <p
          role="status"
          className="rounded-xl border border-sky-100 dark:border-sky-900/50 bg-sky-50 dark:bg-sky-950/40 px-4 py-3 text-sm text-sky-800 dark:text-sky-300"
        >
          {notice}
        </p>
      )}

      <section className="overflow-hidden rounded-2xl border border-sky-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-100 dark:border-slate-800 p-4">
          <div className="relative w-full sm:max-w-xs">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500"
            />
            <input
              type="search"
              aria-label={`Cari ${menu.label}`}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari judul, perusahaan, atau lokasi..."
              className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 py-2.5 pl-9 pr-3 text-sm text-gray-900 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 dark:focus:ring-sky-950/40"
            />
          </div>
          <p className="text-xs text-gray-500 dark:text-slate-400">
            {filtered.length} dari {entries.length} draf
          </p>
        </div>

        {loading ? (
          <div className="p-12 text-center">
            <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-sky-500 border-t-transparent" />
            <p className="text-sm text-gray-500 dark:text-slate-400">Memuat daftar draf...</p>
          </div>
        ) : error ? (
          <div className="p-12 text-center text-red-600 dark:text-red-400">
            <p className="text-sm font-semibold">{error}</p>
          </div>
        ) : entries.length === 0 ? (
          <div className="p-12 text-center">
            <LayoutList
              size={32}
              aria-hidden="true"
              className="mx-auto mb-3 text-sky-400"
            />
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Belum ada {menu.label.toLowerCase()}. Klik Tambah untuk membuat
              draf pertama.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <LayoutList
              size={32}
              aria-hidden="true"
              className="mx-auto mb-3 text-sky-400"
            />
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Tidak ada draf yang cocok dengan pencarian.
            </p>
          </div>
        ) : isProjectModule ? (
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {filtered.map((entry) => (
              <ProjectCard
                key={entry.id}
                entry={entry}
                menu={menu}
                onOpen={setDetailTarget}
                onRequestSubmit={setSubmitTarget}
                submitting={submitting}
              />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table aria-label={`Daftar ${menu.label}`} className="w-full text-left text-sm">
              <thead className="border-b border-sky-100 dark:border-slate-800 bg-sky-50/50 dark:bg-slate-800/80 text-xs text-gray-500 dark:text-slate-400">
                <tr>
                  <th scope="col" className="px-5 py-4">Peluang</th>
                  <th scope="col" className="px-5 py-4">Rincian</th>
                  <th scope="col" className="px-5 py-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filtered.map((entry) => (
                  <OpportunityRow
                    key={entry.id}
                    entry={entry}
                    menu={menu}
                    factFields={factFields}
                    onEdit={onEdit}
                    onOpen={setDetailTarget}
                    onRequestDelete={setDeleteTarget}
                    onRequestSubmit={setSubmitTarget}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {detailTarget && (
        <ProjectDetailDialog
          entry={detailTarget}
          menu={menu}
          onClose={() => setDetailTarget(null)}
          onEdit={onEdit}
          onRequestDelete={setDeleteTarget}
        />
      )}
      {deleteTarget && (
        <PartnerDialog
          role="alertdialog"
          labelledBy="company-delete-title"
          describedBy="company-delete-description"
          onClose={() => setDeleteTarget(null)}
          maxWidth="max-w-md"
        >
          <div className="p-6">
            <span className="mb-4 grid h-11 w-11 place-items-center rounded-full bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400">
              <Trash2 size={22} aria-hidden="true" />
            </span>
            <h2
              id="company-delete-title"
              className="text-lg font-extrabold text-gray-900 dark:text-white"
            >
              Hapus Draf?
            </h2>
            <p
              id="company-delete-description"
              className="mt-2 break-words text-sm leading-relaxed text-gray-600 dark:text-slate-400"
            >
              Draf “{deleteTarget.draft.title || menu.label}” akan dihapus dari
              daftar. Tindakan ini tidak bisa dibatalkan.
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-gray-200 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDelete(deleteTarget.id)
                  setDeleteTarget(null)
                }}
                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                Ya, Hapus Draf
              </button>
            </div>
          </div>
        </PartnerDialog>
      )}
      {submitTarget && (
        <PartnerDialog
          role="alertdialog"
          labelledBy="company-submit-title"
          describedBy="company-submit-description"
          onClose={() => setSubmitTarget(null)}
          maxWidth="max-w-md"
        >
          <div className="p-6">
            <span className="mb-4 grid h-11 w-11 place-items-center rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Send size={22} aria-hidden="true" />
            </span>
            <h2
              id="company-submit-title"
              className="text-lg font-extrabold text-gray-900 dark:text-white"
            >
              Kirim Pengajuan ke Admin?
            </h2>
            <p
              id="company-submit-description"
              className="mt-2 break-words text-sm leading-relaxed text-gray-600 dark:text-slate-400"
            >
              Pengajuan “{submitTarget.draft.title || menu.label}” akan dikirim kepada Admin untuk diperiksa. Setelah dikirim, pengajuan <strong>tidak dapat diedit atau dihapus</strong> sementara menunggu proses pemeriksaan.
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => setSubmitTarget(null)}
                className="rounded-xl border border-gray-200 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onSubmit(submitTarget.id)
                  setSubmitTarget(null)
                }}
                className="rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700"
              >
                Ya, Kirim Pengajuan
              </button>
            </div>
          </div>
        </PartnerDialog>
      )}
    </div>
  )
}
