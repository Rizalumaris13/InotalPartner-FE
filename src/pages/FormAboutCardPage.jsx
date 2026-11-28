import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Save } from 'lucide-react'
import AboutCard from '../components/AboutCard'
import { ABOUT_CARD_ICONS } from '../data/aboutCardIcons'
import {
  createAboutCardApi,
  listAboutCardsApi,
  updateAboutCardApi,
} from '../api/aboutCards'
import {
  ABOUT_CARD_RULES,
  getAboutCardErrorMessage,
  sameAboutCardPayload,
  toAboutCardPayload,
  validateAboutCardForm,
} from '../utils/aboutCards'

const inputClass =
  'mt-2 w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-gray-800 dark:text-slate-100 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100'
const fieldIds = {
  title: 'about-card-title',
  description: 'about-card-description',
  icon: 'about-card-icon',
  url: 'about-card-url',
  sort_order: 'about-card-position',
}

function FieldError({ field, message }) {
  return message ? (
    <p
      id={`${fieldIds[field]}-error`}
      role="alert"
      className="mt-2 text-xs text-red-600"
    >
      {message}
    </p>
  ) : null
}

export default function FormAboutCardPage({
  card = null,
  onFinish,
  onOpenList,
}) {
  const isEditing = Boolean(card)
  const titleRef = useRef(null)
  const operationRef = useRef(null)

  const [cardsCount, setCardsCount] = useState(0)
  const [loadingInitial, setLoadingInitial] = useState(true)
  const [form, setForm] = useState(() => ({
    title: card?.title ?? '',
    description: card?.description ?? '',
    icon: card?.icon ?? ABOUT_CARD_ICONS[0].value,
    url: card?.url ?? '',
    sort_order: String(card?.sort_order ?? 1),
  }))
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [savedRecord, setSavedRecord] = useState(null)

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()

    listAboutCardsApi({ signal: controller.signal })
      .then((cards) => {
        if (!cancelled) {
          const count = Array.isArray(cards) ? cards.length : 0
          setCardsCount(count)
          if (!isEditing) {
            setForm((prev) => ({ ...prev, sort_order: String(count + 1) }))
          }
        }
      })
      .catch((err) => {
        console.warn('Gagal memuat daftar kartu untuk posisi maksimal:', err)
      })
      .finally(() => {
        if (!cancelled) setLoadingInitial(false)
      })

    return () => {
      cancelled = true
      controller.abort()
      operationRef.current?.abort()
    }
  }, [isEditing])

  const maxPosition = Math.max(1, cardsCount + (isEditing ? 0 : 1))

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      const next = { ...current }
      delete next[field]
      return next
    })
    setError('')
    setNotice('')
  }

  const verify = async (saved, signal) => {
    if (signal.aborted) return
    const cards = await listAboutCardsApi({ signal })
    if (signal.aborted) return
    const observed = cards.find((item) => item.id === saved.id)
    if (!observed || !sameAboutCardPayload(observed, saved)) {
      throw new Error(
        'Kartu yang disimpan belum sesuai pada daftar backend. Silakan periksa kembali.',
      )
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (operationRef.current || saving) return

    if (!savedRecord) {
      const validation = validateAboutCardForm(form, maxPosition)
      setErrors(validation)
      const firstError = Object.keys(validation)[0]
      if (firstError) {
        document.getElementById(fieldIds[firstError])?.focus()
        return
      }
    }

    const controller = new AbortController()
    operationRef.current = controller
    setSaving(true)
    setError('')
    setNotice('')
    let accepted = savedRecord

    try {
      if (!accepted) {
        const payload = toAboutCardPayload(form)
        accepted = isEditing
          ? await updateAboutCardApi(card.id, payload)
          : await createAboutCardApi(payload)
        if (controller.signal.aborted) return
        setSavedRecord(accepted)
      }
      await verify(accepted, controller.signal)
      setNotice(
        isEditing
          ? 'Kartu berhasil diperbarui.'
          : 'Kartu baru berhasil disimpan.',
      )
      setTimeout(() => {
        if (onFinish) onFinish()
        else if (onOpenList) onOpenList()
      }, 500)
    } catch (err) {
      if (controller.signal.aborted) return
      const message = getAboutCardErrorMessage(
        err,
        err.response?.status === 404
          ? `Endpoint ${isEditing ? 'PUT' : 'POST'} /api/about/cards${isEditing ? `/${card.id}` : ''} belum tersedia atau kartu tidak ditemukan.`
          : 'Gagal menyimpan kartu. Periksa koneksi backend.',
      )
      setError(
        accepted
          ? `Perubahan diterima, tetapi belum terverifikasi: ${message} Coba simpan/verifikasi ulang.`
          : message,
      )
    } finally {
      if (operationRef.current === controller) operationRef.current = null
      if (!controller.signal.aborted) setSaving(false)
    }
  }

  const fieldProps = (field) => ({
    id: fieldIds[field],
    value: form[field],
    onChange: (event) => updateField(field, event.target.value),
    required: true,
    'aria-required': true,
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby': `${fieldIds[field]}-help${errors[field] ? ` ${fieldIds[field]}-error` : ''}`,
    className: inputClass,
  })

  const previewCard = {
    title: form.title.trim() || 'Judul kartu',
    description:
      form.description.trim() || 'Deskripsi kartu akan terlihat di sini.',
    icon: form.icon,
    url: form.url.trim(),
    sort_order:
      Number.isSafeInteger(Number(form.sort_order)) &&
      Number(form.sort_order) > 0
        ? Number(form.sort_order)
        : 1,
  }

  return (
    <div className="space-y-6 w-full max-w-none pb-12">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            {isEditing ? 'Edit Kartu Memberdayakan Bisnis' : 'Tambah Kartu Memberdayakan Bisnis'}
          </h1>
          <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
            Isi konten dan atur urutan posisi tampil kartu pada bagian “Pilih yang Terbaik”.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenList}
          className="inline-flex items-center gap-2 px-4 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 dark:bg-slate-800 text-gray-700 dark:text-slate-200 rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <ArrowLeft size={16} />
          Kembali ke Daftar
        </button>
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-xl border border-emerald-100 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300"
        >
          {notice}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-100 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm leading-relaxed text-red-700 dark:text-red-300"
        >
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="rounded-2xl border border-sky-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
        <div className="grid gap-8 lg:grid-cols-12 items-start">
          {/* Kolom Kiri: Input Formulir (7 cols) */}
          <fieldset
            disabled={saving || Boolean(savedRecord)}
            className="lg:col-span-7 min-w-0 space-y-5"
          >
            <div>
              <label
                htmlFor={fieldIds.title}
                className="text-xs font-semibold text-gray-700 dark:text-slate-200 block"
              >
                Judul Kartu <span className="text-red-500">*</span>
              </label>
              <input
                ref={titleRef}
                {...fieldProps('title')}
                autoComplete="off"
                placeholder="Contoh: Kolaborasi Fleksibel"
              />
              <p
                id="about-card-title-help"
                className="mt-1.5 text-xs text-gray-500 dark:text-slate-400"
              >
                {ABOUT_CARD_RULES.title.minLength}–
                {ABOUT_CARD_RULES.title.maxLength} karakter, teks polos tanpa tag HTML.
              </p>
              <FieldError field="title" message={errors.title} />
            </div>

            <div>
              <label
                htmlFor={fieldIds.description}
                className="text-xs font-semibold text-gray-700 dark:text-slate-200 block"
              >
                Deskripsi Kartu <span className="text-red-500">*</span>
              </label>
              <textarea
                {...fieldProps('description')}
                rows={4}
                placeholder="Jelaskan poin keunggulan kartu ini..."
              />
              <p
                id="about-card-description-help"
                className="mt-1.5 text-xs text-gray-500 dark:text-slate-400"
              >
                {ABOUT_CARD_RULES.description.minLength}–
                {ABOUT_CARD_RULES.description.maxLength} karakter.
              </p>
              <FieldError field="description" message={errors.description} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor={fieldIds.icon}
                  className="text-xs font-semibold text-gray-700 dark:text-slate-200 block"
                >
                  Pilihan Ikon <span className="text-red-500">*</span>
                </label>
                <select {...fieldProps('icon')}>
                  {ABOUT_CARD_ICONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <p
                  id="about-card-icon-help"
                  className="mt-1.5 text-xs text-gray-500 dark:text-slate-400"
                >
                  Ikon dipilih dari katalog standar.
                </p>
                <FieldError field="icon" message={errors.icon} />
              </div>

              <div>
                <label
                  htmlFor={fieldIds.sort_order}
                  className="text-xs font-semibold text-gray-700 dark:text-slate-200 block"
                >
                  Posisi Tampil <span className="text-red-500">*</span>
                </label>
                <input
                  {...fieldProps('sort_order')}
                  type="number"
                  min={1}
                  max={maxPosition}
                  step={1}
                />
                <p
                  id="about-card-position-help"
                  className="mt-1.5 text-xs leading-relaxed text-gray-500 dark:text-slate-400"
                >
                  Urutan 1–{maxPosition}.
                </p>
                <FieldError field="sort_order" message={errors.sort_order} />
              </div>
            </div>

            <div>
              <label
                htmlFor={fieldIds.url}
                className="text-xs font-semibold text-gray-700 dark:text-slate-200 block"
              >
                URL Tujuan <span className="text-red-500">*</span>
              </label>
              <input
                {...fieldProps('url')}
                type="text"
                placeholder="#program atau https://..."
              />
              <p
                id="about-card-url-help"
                className="mt-1.5 text-xs leading-relaxed text-gray-500 dark:text-slate-400"
              >
                Tautan internal diawali dengan tag pagar (misal: #program). Tautan eksternal menggunakan https://.
              </p>
              <FieldError field="url" message={errors.url} />
            </div>
          </fieldset>

          {/* Kolom Kanan: Pratinjau Langsung Kartu (5 cols) */}
          <section aria-labelledby="about-preview-title" className="lg:col-span-5 min-w-0">
            <h3
              id="about-preview-title"
              className="mb-2 text-xs font-semibold text-gray-700 dark:text-slate-200"
            >
              Pratinjau Kartu
            </h3>
            <div className="rounded-xl bg-sky-50/40 border border-sky-100 dark:border-slate-800 p-4 text-[#0c4a6e]">
              <AboutCard card={previewCard} preview />
            </div>
            <p className="mt-2 text-[11px] text-gray-400 dark:text-slate-500">
              Pratinjau di atas mencerminkan tampilan kartu saat dirender pada halaman publik.
            </p>
          </section>
        </div>

        {/* Footer Tombol Aksi */}
        <div className="mt-8 flex flex-wrap justify-end gap-3 border-t border-gray-100 dark:border-slate-800 pt-5">
          <button
            type="button"
            onClick={onOpenList}
            disabled={saving}
            className="rounded-xl border border-gray-200 dark:border-slate-700 px-5 py-2.5 text-xs font-semibold text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 dark:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50 shadow-xs transition-colors cursor-pointer"
          >
            <Save size={15} aria-hidden="true" />
            {saving
              ? 'Menyimpan & Memverifikasi...'
              : savedRecord
                ? 'Verifikasi Ulang'
                : isEditing
                  ? 'Simpan Perubahan'
                  : 'Simpan Kartu'}
          </button>
        </div>
      </form>
    </div>
  )
}
