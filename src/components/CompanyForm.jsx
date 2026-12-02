import { useState } from 'react'
import {
  Building2,
  CircleCheck,
  Eye,
  LockKeyhole,
  Mail,
  MapPin,
  RotateCcw,
  X,
  Clock,
  Send,
  AlertTriangle,
} from 'lucide-react'
import CompanyIcon from './CompanyIcon'
import PartnerDialog from './PartnerDialog'
import { formatCompanyValue, validateCompanyDraft } from '../utils/companyInputs'

function CompanyField({ field, menuKey, value, error, onChange }) {
  const id = `company-${menuKey}-${field.key}`
  const inputProps = {
    id,
    name: field.key,
    value,
    required: field.required,
    maxLength: field.maxLength || (field.type === 'number' ? 16 : undefined),
    'aria-invalid': error ? true : undefined,
    'aria-describedby':
      [field.hint && `${id}-hint`, error && `${id}-error`]
        .filter(Boolean)
        .join(' ') || undefined,
    onChange: (event) => onChange(field.key, event.target.value),
    className: `w-full min-w-0 rounded-xl border bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm text-gray-800 dark:text-slate-100 outline-none transition placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:ring-2 ${
      error
        ? 'border-red-300 dark:border-red-800 focus:border-red-400 focus:ring-red-100 dark:focus:ring-red-950/40'
        : 'border-gray-200 dark:border-slate-700 focus:border-sky-400 focus:ring-sky-100 dark:focus:ring-sky-950/40'
    } ${field.suffix ? 'pr-16' : ''}`,
  }
  return (
    <div className={`min-w-0 ${field.wide ? 'sm:col-span-2' : ''}`}>
      <label
        htmlFor={id}
        className="mb-2 block text-xs font-semibold text-gray-700 dark:text-slate-300"
      >
        {field.label}
        {field.required && (
          <span className="ml-1 text-sky-600 dark:text-sky-400" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <div className="relative min-w-0">
        {field.type === 'textarea' ? (
          <textarea
            {...inputProps}
            rows={4}
            placeholder={field.placeholder}
            className={`${inputProps.className} resize-y`}
          />
        ) : field.type === 'select' ? (
          <select {...inputProps}>
            <option value="">Pilih {field.label.toLowerCase()}</option>
            {field.options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        ) : (
          <input
            {...inputProps}
            type={field.type === 'number' ? 'text' : field.type}
            inputMode={field.type === 'number' ? 'numeric' : undefined}
            placeholder={
              field.placeholder || (field.type === 'number' ? '0' : undefined)
            }
          />
        )}
        {field.suffix && (
          <span className="pointer-events-none absolute right-3 top-3 text-xs text-gray-500 dark:text-slate-400">
            {field.suffix}
          </span>
        )}
      </div>
      {field.hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs leading-relaxed text-gray-500 dark:text-slate-400">
          {field.hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  )
}

function CompanyPreview({ menu, draft }) {
  const fields = menu.sections.flatMap((section) => section.fields)
  const detailFields = fields.filter((field) =>
    menu.previewFacts.includes(field.key),
  )
  return (
    <aside
      className="editor-preview min-w-0 rounded-2xl border border-sky-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm"
      role="region"
      aria-label="Pratinjau peluang"
    >
      <div className="flex items-center justify-between border-b border-sky-100 dark:border-slate-800 px-5 py-4">
        <div className="flex items-center gap-2 text-sm font-bold text-gray-800 dark:text-slate-100">
          <Eye size={16} className="text-sky-500" />
          Pratinjau
        </div>
        <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[10px] font-semibold text-gray-600 dark:text-slate-400">
          Draf lokal
        </span>
      </div>
      <div className="p-5">
        <div className="mb-4 flex items-center gap-2.5 text-sky-600 dark:text-sky-400">
          <span className="rounded-xl bg-sky-50 dark:bg-sky-950/60 p-2.5">
            <CompanyIcon kind={menu.icon} />
          </span>
          <span className="text-xs font-semibold">{menu.label}</span>
        </div>
        <h2 className="break-words text-lg font-extrabold leading-snug tracking-tight text-gray-900 dark:text-white">
          {draft.title.trim() || menu.previewTitle}
        </h2>
        <div className="mt-4 space-y-2.5 text-xs text-gray-600 dark:text-slate-400">
          {[
            [Building2, draft.company, 'Nama perusahaan'],
            [MapPin, draft.location, 'Lokasi perusahaan'],
            [Mail, draft.contact_email, 'Email narahubung'],
          ].map(([Icon, value, fallback]) => (
            <div key={fallback} className="flex min-w-0 items-start gap-2">
              <Icon size={14} className="mt-0.5 shrink-0 text-gray-400 dark:text-slate-500" />
              <span className="min-w-0 break-words">
                {value.trim() || fallback}
              </span>
            </div>
          ))}
        </div>
        <dl className="mt-5 space-y-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4">
          {detailFields.map((field) => (
            <div
              key={field.key}
              className="flex min-w-0 flex-wrap justify-between gap-x-3 gap-y-1 text-xs"
            >
              <dt className="text-gray-500 dark:text-slate-400">{field.label}</dt>
              <dd className="min-w-0 max-w-full break-words font-semibold text-gray-700 dark:text-slate-200">
                {formatCompanyValue(field, draft[field.key])}
              </dd>
            </div>
          ))}
        </dl>
        {fields
          .filter((field) => field.type === 'textarea')
          .map((field) => (
            <section key={field.key} className="mt-5">
              <h3 className="text-xs font-bold text-gray-800 dark:text-slate-200">{field.label}</h3>
              <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed text-gray-600 dark:text-slate-400">
                {draft[field.key].trim() ||
                  'Isi formulir untuk melihat rincian di sini.'}
              </p>
            </section>
          ))}
        <div className="mt-5 flex items-start gap-2 border-t border-gray-100 dark:border-slate-800 pt-4 text-xs leading-relaxed text-gray-500 dark:text-slate-400">
          <LockKeyhole size={14} className="mt-0.5 shrink-0" />
          <p>Pratinjau saja. Peluang ini belum disimpan atau dipublikasikan.</p>
        </div>
      </div>
    </aside>
  )
}

export default function CompanyForm({
  menu,
  initialDraft,
  editing,
  status = 'draft',
  saving = false,
  submitting = false,
  onSave,
  onSubmit,
  onCancel,
  companyProfile = null,
}) {
  const [draft, setDraft] = useState(initialDraft)
  const [errors, setErrors] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false)

  const isPending = status === 'pending'
  const isSupportedModule = ['companyCollaborations', 'companyProjects', 'companyInvestments', 'companyJobs', 'companyInternships'].includes(menu.key)
  const isProjectOrInvestmentModule = ['companyProjects', 'companyInvestments', 'companyJobs', 'companyInternships'].includes(menu.key)
  const profileFieldKeys = ['company', 'location', 'contact_email']

  const fields = menu.sections.flatMap((section) => section.fields)
  const countableFields = isProjectOrInvestmentModule
    ? fields.filter((f) => !profileFieldKeys.includes(f.key))
    : fields
  const completed = countableFields.filter(
    (field) => field.required && (draft[field.key] || '').trim(),
  ).length
  const total = countableFields.filter((field) => field.required).length

  const updateDraft = (key, value) => {
    if (isProjectOrInvestmentModule && profileFieldKeys.includes(key)) return
    const nextDraft = { ...draft, [key]: value }
    setDraft(nextDraft)
    if (submitted) setErrors(validateCompanyDraft(menu, nextDraft))
  }

  const resetDraft = () => {
    setDraft(initialDraft)
    setErrors({})
    setSubmitted(false)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const nextErrors = validateCompanyDraft(menu, draft)
    setSubmitted(true)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      const firstError = fields.find((field) => nextErrors[field.key])
      if (firstError)
        event.currentTarget.elements.namedItem(firstError.key)?.focus()
      return
    }
    onSave(draft)
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onCancel}
            className="mb-3 inline-flex items-center gap-2 rounded-lg text-xs font-semibold text-sky-700 dark:text-sky-400 hover:text-sky-800 dark:hover:text-sky-300"
          >
            <X size={14} aria-hidden="true" />
            Tutup form
          </button>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-sky-600 dark:text-sky-400">
            Peluang perusahaan
          </p>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-extrabold tracking-tight text-gray-900 dark:text-white">
              {isPending ? 'Detail' : editing ? 'Ubah' : 'Tambah'} {menu.label}
            </h1>
            {isSupportedModule && (
              isPending ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/60 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                  <Clock size={12} />
                  Menunggu Pemeriksaan
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                  Draf
                </span>
              )
            )}
          </div>
          <p className="mt-1 text-sm leading-relaxed text-gray-500 dark:text-slate-400">
            {menu.description}
          </p>
        </div>
      </header>

      {isPending && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/40 p-4 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
          <Clock size={18} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <div>
            <p className="font-bold text-amber-900 dark:text-amber-200">Pengajuan Ini Sedang Menunggu Pemeriksaan Admin</p>
            <p className="mt-0.5">
              Data pengajuan ini telah berhasil dikirim ke Admin dan saat ini terkunci dari perubahan atau penghapusan. Anda tetap dapat meninjau rincian isian di bawah ini.
            </p>
          </div>
        </div>
      )}

      <div className="grid min-w-0 grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <form
          aria-label={`Form ${menu.label}`}
          noValidate
          onSubmit={handleSubmit}
          className="min-w-0 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-slate-400">
            <span>
              <span className="font-semibold text-sky-600 dark:text-sky-400">
                {completed}/{total}
              </span>{' '}
              kolom wajib terisi
            </span>
            <span>
              Tanda <span className="text-sky-600 dark:text-sky-400">*</span> wajib diisi
            </span>
          </div>
          {menu.sections.map((section, index) => {
            const isFirstSection = index === 0
            const sectionFields = isProjectOrInvestmentModule && isFirstSection && companyProfile
              ? section.fields.filter((f) => !profileFieldKeys.includes(f.key))
              : section.fields

            return (
              <section
                key={section.title}
                className="rounded-2xl border border-sky-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm"
              >
                <div className="flex items-start gap-3 border-b border-gray-100 dark:border-slate-800 px-5 py-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-50 dark:bg-sky-950/60 text-xs font-bold text-sky-600 dark:text-sky-400">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h2 className="text-sm font-bold text-gray-800 dark:text-slate-100">
                      {section.title}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-gray-500 dark:text-slate-400">
                      {section.description}
                    </p>
                  </div>
                </div>
                {isProjectOrInvestmentModule && isFirstSection && companyProfile && (
                  <div className="mx-5 mt-5 rounded-xl border border-sky-100 dark:border-slate-700 bg-sky-50/60 dark:bg-slate-800/60 p-4">
                    <p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-sky-600 dark:text-sky-400">
                      Identitas Perusahaan (dari Company Profile)
                    </p>
                    <div className="space-y-2">
                      {[
                        [Building2, companyProfile.company_name, 'Nama perusahaan'],
                        [MapPin, companyProfile.address, 'Alamat perusahaan'],
                        [Mail, companyProfile.email, 'Email narahubung'],
                      ].map(([Icon, value, label]) => (
                        <div key={label} className="flex min-w-0 items-center gap-2.5 text-sm">
                          <Icon size={15} className="shrink-0 text-sky-500 dark:text-sky-400" />
                          <span className="min-w-0 break-words font-medium text-gray-800 dark:text-slate-200">
                            {(value || '').trim() || label}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-gray-500 dark:text-slate-400">
                      <LockKeyhole size={12} className="mt-0.5 shrink-0" />
                      Data ini otomatis dari profil perusahaan dan tidak dapat diubah di formulir peluang.
                    </p>
                  </div>
                )}
                <div className="grid grid-cols-1 gap-x-5 gap-y-5 p-5 sm:grid-cols-2">
                  {sectionFields.map((field) => (
                    <CompanyField
                      key={field.key}
                      field={field}
                      menuKey={menu.key}
                      value={draft[field.key]}
                      error={errors[field.key]}
                      onChange={updateDraft}
                    />
                  ))}
                </div>
              </section>
            )
          })}
          {submitted &&
            (Object.keys(errors).length ? (
              <p
                role="alert"
                className="rounded-xl border border-red-100 dark:border-red-900/50 bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-700 dark:text-red-300"
              >
                Lengkapi atau perbaiki kolom yang ditandai sebelum menyimpan
                draf.
              </p>
            ) : (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-sky-100 dark:border-sky-900/50 bg-sky-50 dark:bg-sky-950/40 p-4 text-sm text-sky-800 dark:text-sky-300"
              >
                <CircleCheck size={18} className="mt-0.5 shrink-0" />
                <p>Isian sudah valid. Draf belum disimpan atau dipublikasikan.</p>
              </div>
            ))}
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sky-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
            {!isPending && (
              <>
                <button
                  type="submit"
                  disabled={saving || submitting}
                  className="flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                >
                  {saving ? (
                    <>
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <CircleCheck size={16} aria-hidden="true" />
                      Simpan draf
                    </>
                  )}
                </button>
                {isSupportedModule && editing && onSubmit && (
                  <button
                    type="button"
                    disabled={saving || submitting}
                    onClick={() => {
                      const nextErrors = validateCompanyDraft(menu, draft)
                      setSubmitted(true)
                      setErrors(nextErrors)
                      if (Object.keys(nextErrors).length) {
                        const firstError = fields.find((field) => nextErrors[field.key])
                        if (firstError) document.getElementById(`company-${menu.key}-${firstError.key}`)?.focus()
                        return
                      }
                      setConfirmSubmitOpen(true)
                    }}
                    className="flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        Mengirim...
                      </>
                    ) : (
                      <>
                        <Send size={15} aria-hidden="true" className="dark:text-amber-200" />
                        Kirim Pengajuan
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetDraft}
                  disabled={saving || submitting}
                  className="flex items-center gap-2 rounded-xl border border-gray-200 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-gray-600 dark:text-slate-300 transition hover:bg-gray-50 dark:hover:bg-slate-800 disabled:opacity-50"
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  Kosongkan Form
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onCancel}
              disabled={saving || submitting}
              className="flex items-center gap-2 rounded-xl border border-gray-200 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-gray-600 dark:text-slate-300 transition hover:bg-gray-50 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              {isPending ? 'Kembali ke Daftar' : 'Batal'}
            </button>
            {!['companyCollaborations', 'companyProjects', 'companyInvestments', 'companyJobs', 'companyInternships'].includes(menu.key) && (
              <p className="w-full text-xs text-gray-500 dark:text-slate-400">
                Draf hanya tersimpan di halaman ini; penyimpanan ke backend belum
                tersedia.
              </p>
            )}
          </div>
        </form>
        <CompanyPreview menu={menu} draft={draft} />
      </div>

      {confirmSubmitOpen && (
        <PartnerDialog
          role="alertdialog"
          labelledBy="company-form-submit-title"
          describedBy="company-form-submit-desc"
          onClose={() => setConfirmSubmitOpen(false)}
          maxWidth="max-w-md"
        >
          <div className="p-6">
            <span className="mb-4 grid h-11 w-11 place-items-center rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Send size={22} aria-hidden="true" />
            </span>
            <h2
              id="company-form-submit-title"
              className="text-lg font-extrabold text-gray-900 dark:text-white"
            >
              Kirim Pengajuan ke Admin?
            </h2>
            <p
              id="company-form-submit-desc"
              className="mt-2 break-words text-sm leading-relaxed text-gray-600 dark:text-slate-400"
            >
              Pengajuan ini akan dikirim kepada Admin untuk diperiksa. Setelah dikirim, pengajuan <strong>tidak dapat diedit atau dihapus</strong> sementara menunggu proses pemeriksaan.
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="rounded-xl border border-gray-200 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmSubmitOpen(false)
                  onSubmit(draft)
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
