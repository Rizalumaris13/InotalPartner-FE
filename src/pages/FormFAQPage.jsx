import { useState, useEffect } from 'react'
import {
  Save,
  List,
  AlertCircle,
  ShieldAlert,
  X,
} from 'lucide-react'
import {
  createAboutFAQApi,
  getAboutFAQByIdApi,
  updateAboutFAQApi,
} from '../api/about'
import { useAuth } from '../hooks/useAuth'

function toFAQDraft(data) {
  return {
    question: data?.question || '',
    answer: data?.answer || '',
    displayOrder: typeof data?.display_order === 'number' ? data.display_order : 0,
    isActive: data?.is_active !== false,
  }
}

export default function FormFAQPage({
  editingFAQ = null,
  onFinish,
  onOpenList,
}) {
  const { role, user } = useAuth()
  const currentRole =
    (typeof user?.role === 'object' ? user?.role?.name : user?.role) ||
    role ||
    'guest'
  const isAdmin = currentRole === 'admin' || currentRole === 'super_admin'

  const isEditing = !!editingFAQ

  const [source, setSource] = useState(editingFAQ)
  const [draft, setDraft] = useState(() => toFAQDraft(editingFAQ))
  const { question, answer, displayOrder, isActive } = draft
  const [loadingDetail, setLoadingDetail] = useState(!!editingFAQ?.id)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Prop identity matters: a refreshed record with the same ID is a new source.
  // Adjust before commit rather than remounting inputs or resetting in an effect.
  if (source !== editingFAQ) {
    setSource(editingFAQ)
    setDraft(toFAQDraft(editingFAQ))
    setLoadingDetail(!!editingFAQ?.id)
    setError('')
  }

  const updateDraft = (changes) => setDraft((previous) => ({ ...previous, ...changes }))

  useEffect(() => {
    if (!editingFAQ?.id) return
    let cancelled = false

    const loadDetail = async () => {
      try {
        const freshData = await getAboutFAQByIdApi(editingFAQ.id)
        if (!cancelled && freshData) setDraft(toFAQDraft(freshData))
      } catch (err) {
        // The seeded props remain usable when the optional refresh fails.
        console.warn('Gagal memuat detail terbaru FAQ:', err)
      } finally {
        if (!cancelled) setLoadingDetail(false)
      }
    }

    loadDetail()
    return () => {
      cancelled = true
    }
  }, [editingFAQ])

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!isAdmin) {
      setError('Hanya admin dan super_admin yang dapat menyimpan data FAQ.')
      return
    }

    const trimmedQuestion = question.trim()
    const trimmedAnswer = answer.trim()

    if (!trimmedQuestion) {
      setError('Pertanyaan FAQ wajib diisi.')
      return
    }
    if (trimmedQuestion.length > 255) {
      setError('Pertanyaan maksimal 255 karakter.')
      return
    }
    if (!trimmedAnswer) {
      setError('Jawaban FAQ wajib diisi.')
      return
    }

    const parsedOrder = parseInt(displayOrder, 10)
    if (isNaN(parsedOrder) || parsedOrder < 0) {
      setError('Urutan tampil harus berupa angka minimal 0.')
      return
    }

    setSaving(true)
    setError('')

    const payload = {
      question: trimmedQuestion,
      answer: trimmedAnswer,
      display_order: parsedOrder,
      is_active: isActive,
    }

    try {
      if (isEditing) {
        await updateAboutFAQApi(editingFAQ.id, payload)
        alert('Data FAQ berhasil diperbarui.')
      } else {
        await createAboutFAQApi(payload)
        alert('Pertanyaan FAQ baru berhasil ditambahkan.')
      }

      if (onFinish) {
        onFinish()
      } else if (onOpenList) {
        onOpenList()
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Gagal menyimpan data FAQ'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 w-full max-w-none">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            {isEditing ? 'Edit Pertanyaan FAQ' : 'Tambah FAQ Baru'}
          </h1>
        </div>

        <button
          type="button"
          onClick={onOpenList}
          className="inline-flex items-center gap-2 px-4 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <List size={16} />
          Kembali ke Daftar
        </button>
      </div>

      {!isAdmin && (
        <div className="flex items-center gap-3 p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 rounded-2xl text-amber-800 dark:text-amber-300 text-xs">
          <ShieldAlert size={18} className="shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            Hanya <strong>Admin</strong> atau <strong>Super Admin</strong> yang
            diizinkan untuk menambah atau mengedit FAQ.
          </span>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 rounded-2xl text-red-700 dark:text-red-300 text-xs animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0 text-red-600 dark:text-red-400" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError('')}
            className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 p-1"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 border border-sky-100 dark:border-slate-800 rounded-2xl shadow-sm p-6 sm:p-8">
        {loadingDetail ? (
          <div className="py-16 text-center text-gray-400 dark:text-slate-500">
            <div className="w-8 h-8 border-2 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs font-medium">Memuat detail data FAQ...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="faq-question" className="text-xs font-semibold text-gray-700 dark:text-slate-300">
                  Pertanyaan <span className="text-red-500">*</span>
                </label>
                <span
                  className={`text-[11px] ${
                    question.length > 255
                      ? 'text-red-500 font-bold'
                      : 'text-gray-400 dark:text-slate-500'
                  }`}
                >
                  {question.length}/255 karakter
                </span>
              </div>
              <input
                id="faq-question"
                type="text"
                value={question}
                onChange={(e) => updateDraft({ question: e.target.value })}
                maxLength={255}
                disabled={!isAdmin || saving}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-gray-800 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 focus:bg-white dark:focus:bg-slate-800 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="faq-answer" className="text-xs font-semibold text-gray-700 dark:text-slate-300">
                Jawaban <span className="text-red-500">*</span>
              </label>
              <textarea
                id="faq-answer"
                rows={7}
                value={answer}
                onChange={(e) => updateDraft({ answer: e.target.value })}
                disabled={!isAdmin || saving}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-gray-800 dark:text-slate-100 placeholder:text-gray-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 focus:bg-white dark:focus:bg-slate-800 transition-colors resize-y leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700 dark:text-slate-300">
                  Urutan Tampil (Display Order)
                </label>
                <input
                  type="number"
                  min={0}
                  value={displayOrder}
                  onChange={(e) => updateDraft({ displayOrder: e.target.value })}
                  disabled={!isAdmin || saving}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-gray-800 dark:text-slate-100 focus:outline-none focus:border-sky-500 focus:bg-white dark:focus:bg-slate-800 transition-colors"
                />
              </div>

              <div>
                <label id="faq-publication-label" htmlFor="faq-publication-toggle" className="block text-xs font-bold text-gray-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Status Publikasi
                </label>
                <button
                  id="faq-publication-toggle"
                  type="button"
                  role="switch"
                  aria-checked={isActive}
                  aria-labelledby="faq-publication-label"
                  aria-describedby="faq-publication-help"
                  onClick={() => setDraft((previous) => ({ ...previous, isActive: !previous.isActive }))}
                  disabled={!isAdmin || saving}
                  className="w-full min-h-[46px] flex items-center gap-3 px-4 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-200 dark:border-slate-700 rounded-xl text-left text-xs font-bold text-gray-700 dark:text-slate-200 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span aria-hidden="true" className={`relative h-6 w-11 shrink-0 rounded-full transition-colors motion-reduce:transition-none ${isActive ? 'bg-sky-500' : 'bg-gray-200 dark:bg-slate-700'}`}>
                    <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full border bg-white dark:bg-slate-100 transition-transform motion-reduce:transition-none ${isActive ? 'translate-x-5 border-white dark:border-slate-100' : 'translate-x-0 border-gray-300 dark:border-slate-600'}`} />
                  </span>
                  <span className={isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-400 dark:text-slate-500'}>
                    {isActive ? 'Aktif (Ditampilkan)' : 'Nonaktif (Disembunyikan)'}
                  </span>
                </button>
                <p id="faq-publication-help" className="text-[11px] text-gray-400 dark:text-slate-500 mt-1">
                  Pilih apakah FAQ ini langsung dapat dilihat oleh publik.
                </p>
              </div>
            </div>

            <div className="pt-6 border-t border-gray-100 dark:border-slate-800 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onOpenList}
                disabled={saving}
                className="px-5 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Batal
              </button>

              {isAdmin && (
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-sky-500 hover:bg-sky-600 disabled:bg-sky-300 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                >
                  {saving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <Save size={16} />
                      <span>{isEditing ? 'Simpan Perubahan' : 'Simpan FAQ'}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
