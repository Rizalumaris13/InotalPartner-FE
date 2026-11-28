import { useEffect, useRef, useState } from 'react'
import { Eye, RefreshCw, Save, Trash2, Upload } from 'lucide-react'
import EditorTextField from '../components/EditorTextField'
import ScaledPreview from '../components/ScaledPreview'
import HomepageCtaSection from '../components/HomepageCtaSection'
import {
  HOMEPAGE_CTA_PATH, createHomepageCtaApi, deleteHomepageCtaApi,
  getHomepageCtaApi, updateHomepageCtaApi,
} from '../api/homepageCta'
import { resolveImageUrl, uploadImageApi } from '../api/posts'
import { useFeedback } from '../hooks/useFeedback'
import {
  DEFAULT_HOMEPAGE_CTA, HOMEPAGE_CTA_FIELDS, HOMEPAGE_CTA_HELP, HOMEPAGE_CTA_LABELS,
  HOMEPAGE_CTA_ROLES, HOMEPAGE_CTA_RULES, HOMEPAGE_CTA_TARGETS, HOMEPAGE_CTA_TEXT_FIELDS,
} from '../data/homepageCta'
import { toHomepageCtaPayload, validateHomepageCta } from '../utils/homepageCta'
import { getApiErrorMessage } from '../utils/apiErrors'
import { validateImageFile } from '../utils/imageUrl'

const SUCCESS_MESSAGES = {
  create: 'Pengaturan CTA berhasil dibuat.',
  update: 'Pengaturan CTA berhasil diperbarui.',
  delete: 'Pengaturan CTA berhasil dihapus. Tampilan bawaan digunakan kembali.',
}

const inputClass =
  'mt-2 w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-gray-800 dark:text-slate-100 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100'

export default function HomepageCtaPage({ role }) {
  const currentRole = typeof role === 'object' ? role?.name : role
  if (!HOMEPAGE_CTA_ROLES.includes(currentRole)) {
    return <p role="alert" className="text-sm text-red-600">Kamu tidak memiliki akses untuk mengatur CTA beranda.</p>
  }
  return <HomepageCtaEditor />
}

function HomepageCtaEditor() {
  const { confirmAction, feedback } = useFeedback()
  const [form, setForm] = useState(DEFAULT_HOMEPAGE_CTA)
  const [load, setLoad] = useState({ status: 'loading', record: null, message: '' })
  const [refresh, setRefresh] = useState(0)
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState(null)
  const [error, setError] = useState('')
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [upload, setUpload] = useState({ uploading: false, message: '' })
  const alive = useRef(false)
  const action = useRef(null)
  const locked = busy || Boolean(pending)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      action.current?.abort()
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    getHomepageCtaApi({ signal: controller.signal })
      .then((record) => {
        if (controller.signal.aborted) return
        setLoad({ status: 'ready', record, message: '' })
        setForm(record ?? DEFAULT_HOMEPAGE_CTA)
      })
      .catch((err) => {
        if (controller.signal.aborted) return
        const status = err?.response?.status
        const message = status === 404
          ? `Pengaturan belum tersedia di backend (404 Not Found). Endpoint GET /api${HOMEPAGE_CTA_PATH} tidak ditemukan.`
          : status === 401
          ? 'Sesi Anda telah berakhir (401 Unauthorized). Silakan masuk kembali.'
          : status === 403
          ? 'Anda tidak memiliki hak akses (403 Forbidden) untuk mengelola CTA beranda.'
          : status >= 500
          ? `Terjadi kesalahan pada server (${status}). Coba lagi nanti atau Muat Ulang.`
          : getApiErrorMessage(err, 'Gagal memuat pengaturan CTA beranda. Periksa koneksi lalu Muat Ulang.')
        setLoad({ status: 'error', record: null, message })
      })
    return () => controller.abort()
  }, [refresh])

  const verify = async (change, signal) => {
    const record = await getHomepageCtaApi({ signal })
    if (!alive.current || signal.aborted) return
    const matches = change.kind === 'delete'
      ? record === null
      : record && HOMEPAGE_CTA_FIELDS.every((key) => record[key] === change.payload[key])
    if (!matches) {
      throw new Error('Perubahan diterima, tetapi hasil baca ulang belum sesuai. Pilih Verifikasi Ulang tanpa mengirim ulang.')
    }
    setLoad({ status: 'ready', record, message: '' })
    setForm(record ?? DEFAULT_HOMEPAGE_CTA)
    setPending(null)
    setErrors({})
    setNotice(SUCCESS_MESSAGES[change.kind])
  }

  const save = async (event) => {
    event.preventDefault()
    if (action.current || locked || load.status !== 'ready') return
    setError('')
    setNotice('')
    const invalid = validateHomepageCta(form)
    setErrors(invalid)
    const first = HOMEPAGE_CTA_FIELDS.find((key) => invalid[key])
    if (first) {
      document.getElementById(`cta-${first}`)?.focus()
      return
    }
    const currentId = load.record?.id
    const change = {
      kind: currentId ? 'update' : 'create',
      payload: { ...toHomepageCtaPayload(form), ...(load.record?.section_label ? { section_label: load.record.section_label } : {}) },
    }
    const controller = new AbortController()
    action.current = controller
    setBusy(true)
    let accepted = false
    try {
      if (currentId) {
        await updateHomepageCtaApi(currentId, change.payload, { signal: controller.signal })
      } else {
        await createHomepageCtaApi(change.payload, { signal: controller.signal })
      }
      if (!alive.current || controller.signal.aborted) return
      accepted = true
      setPending(change)
      await verify(change, controller.signal)
    } catch (err) {
      if (alive.current && !controller.signal.aborted) {
        // Respons hilang tidak membuktikan backend menolak perubahan.
        const uncertain = err?.isAxiosError && !err.response
        if (uncertain) setPending(change)
        setError(getApiErrorMessage(err, accepted || uncertain
          ? 'Hasil penyimpanan belum dapat dipastikan. Pilih Verifikasi Ulang tanpa mengirim ulang perubahan.'
          : 'Gagal menyimpan pengaturan. Isian tetap disimpan di formulir.'))
      }
    } finally {
      if (action.current === controller) action.current = null
      if (alive.current && !controller.signal.aborted) setBusy(false)
    }
  }

  const remove = async () => {
    const currentId = load.record?.id
    if (action.current || locked || load.status !== 'ready' || !currentId) return
    const change = { kind: 'delete', payload: null }
    const controller = new AbortController()
    action.current = controller
    setBusy(true)
    setError('')
    setNotice('')
    let accepted = false
    try {
      const confirmed = await confirmAction('Judul, deskripsi, tombol, dan logo kembali ke tampilan bawaan beranda.', {
        title: 'Hapus Pengaturan CTA?', confirmLabel: 'Ya, Hapus Pengaturan', danger: true,
      })
      if (!confirmed || !alive.current || controller.signal.aborted) return
      await deleteHomepageCtaApi(currentId, { signal: controller.signal })
      if (!alive.current || controller.signal.aborted) return
      accepted = true
      setPending(change)
      await verify(change, controller.signal)
    } catch (err) {
      if (alive.current && !controller.signal.aborted) {
        const uncertain = err?.isAxiosError && !err.response
        if (uncertain) setPending(change)
        setError(getApiErrorMessage(err, accepted || uncertain
          ? 'Hasil penghapusan belum dapat dipastikan. Pilih Verifikasi Ulang tanpa menghapus ulang.'
          : 'Gagal menghapus pengaturan. Isian tetap disimpan di formulir.'))
      }
    } finally {
      if (action.current === controller) action.current = null
      if (alive.current && !controller.signal.aborted) setBusy(false)
    }
  }

  const reload = async () => {
    if (action.current || busy || load.status === 'loading') return
    setError('')
    setNotice('')
    setUpload({ uploading: false, message: '' })
    if (!pending) {
      setForm(DEFAULT_HOMEPAGE_CTA)
      setErrors({})
      setLoad({ status: 'loading', record: null, message: '' })
      setRefresh((value) => value + 1)
      return
    }
    const controller = new AbortController()
    action.current = controller
    setBusy(true)
    try {
      await verify(pending, controller.signal)
    } catch (err) {
      if (alive.current && !controller.signal.aborted) setError(getApiErrorMessage(err, 'Hasil perubahan belum dapat diverifikasi. Coba Verifikasi Ulang.'))
    } finally {
      if (action.current === controller) action.current = null
      if (alive.current && !controller.signal.aborted) setBusy(false)
    }
  }

  const setField = (key, value) => {
    if (action.current || locked) return
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: '' }))
    setError('')
    setNotice('')
  }

  const uploadLogo = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || locked) return
    const invalid = validateImageFile(file)
    if (invalid) {
      setUpload({ uploading: false, message: invalid })
      return
    }
    setUpload({ uploading: true, message: '' })
    setError('')
    setNotice('')
    try {
      const url = await uploadImageApi(file)
      if (!url) throw new Error('Backend tidak mengembalikan URL gambar.')
      setField('logo_url', url)
      setUpload({ uploading: false, message: '' })
    } catch (err) {
      if (alive.current) setUpload({ uploading: false, message: getApiErrorMessage(err, 'Gagal mengunggah logo. Coba lagi.') })
    }
  }

  const editingDisabled = locked || load.status !== 'ready'
  const logoPreview = resolveImageUrl(form.logo_url || '')

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-sky-600">Beranda · CTA Beranda</p>
          <h1 className="text-xl font-extrabold tracking-tight text-gray-900 dark:text-white">Ajakan Bergabung</h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-gray-500 dark:text-slate-400">
            Atur kartu ajakan bergabung di bagian bawah beranda: judul, deskripsi, teks tombol, tujuan tombol, dan logo.
            {' '}Muat Ulang mengambil data server dan membuang draf yang belum disimpan.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={reload} disabled={busy || load.status === 'loading'}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-50 px-4 py-2.5 text-sm font-semibold text-sky-700 hover:bg-sky-100 disabled:opacity-50">
            <RefreshCw size={16} aria-hidden="true" />{pending ? 'Verifikasi Ulang' : 'Muat Ulang'}
          </button>
          {load.record && <button type="button" onClick={remove} disabled={locked || load.status !== 'ready'}
            className="inline-flex items-center gap-2 rounded-xl bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-sm font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 disabled:opacity-50">
            <Trash2 size={16} aria-hidden="true" />Hapus Pengaturan
          </button>}
        </div>
      </div>

      {notice && <p role="status" className="rounded-xl border border-sky-100 dark:border-slate-800 bg-sky-50 px-4 py-3 text-sm text-sky-800">{notice}</p>}
      {error && <p role="alert" className="rounded-xl border border-red-100 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</p>}
      {load.status === 'loading' ? (
        <p role="status" className="rounded-2xl border border-sky-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-sm text-gray-500 dark:text-slate-400">Memuat pengaturan...</p>
      ) : (
        <>
          {load.status === 'error' && <p role="alert" className="rounded-xl border border-red-100 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">{load.message}</p>}
          {load.status === 'ready' && !load.record && <p className="rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-800">CTA beranda belum diatur. Tampilan bawaan tetap muncul sampai pengaturan dibuat.</p>}
          <form aria-label="Pengaturan CTA Beranda" onSubmit={save} noValidate className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <fieldset disabled={locked} className="min-w-0 space-y-4 rounded-2xl border border-sky-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <legend className="sr-only">Isi CTA Beranda</legend>
              <h2 className="text-sm font-bold text-gray-800 dark:text-slate-100">Teks dan tombol</h2>
              {HOMEPAGE_CTA_TEXT_FIELDS.map((key) => (
                <EditorTextField key={key} id={`cta-${key}`} label={HOMEPAGE_CTA_LABELS[key]}
                  value={form[key]} onChange={(value) => setField(key, value)}
                  textarea={key === 'description'}
                  error={errors[key]}
                  help={`${Array.from(form[key]).length}/${HOMEPAGE_CTA_RULES[key].maxLength} karakter · ${HOMEPAGE_CTA_HELP[key]}`} />
              ))}

              <div>
                <label htmlFor="cta-button_target" className="text-xs font-semibold text-gray-600 dark:text-slate-300">{HOMEPAGE_CTA_LABELS.button_target}</label>
                <select id="cta-button_target" value={form.button_target}
                  onChange={(event) => setField('button_target', event.target.value)}
                  aria-invalid={Boolean(errors.button_target)}
                  aria-describedby={`cta-button_target-help${errors.button_target ? ' cta-button_target-error' : ''}`}
                  className={inputClass}>
                  {HOMEPAGE_CTA_TARGETS.map((target) => (
                    <option key={target.value} value={target.value}>{target.label}</option>
                  ))}
                </select>
                <p id="cta-button_target-help" className="mt-1 text-xs text-gray-400 dark:text-slate-500">{HOMEPAGE_CTA_HELP.button_target}</p>
                {errors.button_target && <p id="cta-button_target-error" role="alert" className="mt-1 text-xs text-red-600">{errors.button_target}</p>}
              </div>

              <div>
                <label htmlFor="cta-logo_url" className="text-xs font-semibold text-gray-600 dark:text-slate-300">{HOMEPAGE_CTA_LABELS.logo_url}</label>
                <input id="cta-logo_url" value={form.logo_url} onChange={(event) => setField('logo_url', event.target.value)}
                  aria-invalid={Boolean(errors.logo_url)}
                  aria-describedby={`cta-logo_url-help${errors.logo_url ? ' cta-logo_url-error' : ''}`}
                  className={inputClass} />
                <p id="cta-logo_url-help" className="mt-1 text-xs text-gray-400 dark:text-slate-500">{HOMEPAGE_CTA_HELP.logo_url}</p>
                {errors.logo_url && <p id="cta-logo_url-error" role="alert" className="mt-1 text-xs text-red-600">{errors.logo_url}</p>}
                <div className="relative mt-3 flex flex-wrap items-center gap-2">
                  <input id="cta-logo-file" type="file" accept="image/jpeg,image/png,image/webp"
                    onChange={uploadLogo} aria-label="Unggah Logo CTA"
                    aria-describedby="cta-logo-upload-help"
                    className="peer sr-only" />
                  <label htmlFor="cta-logo-file"
                    className={`inline-flex items-center gap-2 rounded-xl border border-sky-100 dark:border-slate-800 bg-sky-50 px-3.5 py-2.5 text-xs font-semibold text-sky-700 peer-focus:ring-2 peer-focus:ring-sky-400 ${editingDisabled ? 'opacity-50' : 'cursor-pointer hover:bg-sky-100'}`}>
                    <Upload size={15} aria-hidden="true" />
                    Unggah Logo
                  </label>
                  {form.logo_url && (
                    <button type="button" onClick={() => setField('logo_url', '')} disabled={editingDisabled}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-100 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50">
                      <Trash2 size={14} aria-hidden="true" />
                      Hapus Logo
                    </button>
                  )}
                  <p id="cta-logo-upload-help" className="w-full mt-2 text-xs text-gray-500 dark:text-slate-400">
                    JPG, PNG, atau WEBP. Maksimal 5 MB. File langsung diunggah, lalu URL-nya dipakai saat Simpan.
                  </p>
                  {upload.uploading && <p role="status" className="w-full mt-2 text-xs text-sky-700">Mengunggah logo...</p>}
                  {upload.message && <p role="alert" className="w-full mt-2 text-xs text-red-600">{upload.message}</p>}
                </div>
              </div>

              <button type="submit" disabled={locked || load.status !== 'ready'} className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50">
                <Save size={16} aria-hidden="true" />{busy ? 'Memproses...' : load.record ? 'Simpan Perubahan' : 'Buat Pengaturan'}
              </button>
            </fieldset>
            <section aria-label="Pratinjau CTA Beranda" className="editor-preview min-w-0 overflow-x-hidden rounded-2xl border border-sky-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
              <div className="flex items-center gap-2 border-b border-sky-50 px-5 py-4">
                <Eye size={16} aria-hidden="true" className="text-sky-500" />
                <h2 className="text-sm font-bold text-gray-800 dark:text-slate-100">Pratinjau bagian</h2>
              </div>
              <p className="px-5 pt-3 text-xs leading-relaxed text-gray-500 dark:text-slate-400">Pratinjau mengikuti formulir dan diskalakan dari lebar desktop. Tombol tidak aktif di pratinjau.</p>
              <ScaledPreview>
                <div className="bg-gray-50 dark:bg-slate-800 py-8">
                  <HomepageCtaSection configuration={toHomepageCtaPayload(form)} preview />
                </div>
              </ScaledPreview>
            </section>
          </form>
        </>
      )}
      {feedback}
    </div>
  )
}
