import { useCallback, useEffect, useRef, useState } from 'react'
import {
  FileText,
  Video,
  ChartNoAxesColumnIncreasing,
  Users,
  MessageCircleQuestion,
  ListChecks,
  Megaphone,
  Sparkles,
  Layers,
  LayoutList,
  ExternalLink,
  ChevronRight,
  Upload,
  RefreshCw,
  Save,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Image as ImageIcon,
} from 'lucide-react'
import {
  getPageBannerApi,
  createPageBannerApi,
  updatePageBannerApi,
} from '../api/pageBanners'
import { uploadImageApi, resolveImageUrl } from '../api/posts'
import { DEFAULT_PAGE_BANNERS } from '../data/pageBanners'
import {
  getPageBannerErrorMessage,
  toPageBannerPayload,
  validateBannerImageFile,
  validatePageBannerForm,
} from '../utils/pageBanners'

const SHORTCUT_ITEMS = [
  {
    key: 'aboutCards',
    title: 'Memberdayakan Bisnis',
    description: 'Kelola daftar kartu memberdayakan bisnis.',
    icon: LayoutList,
  },
  {
    key: 'listVideo',
    title: 'Video Profil',
    description: 'Video dan deskripsi profil.',
    icon: Video,
  },
  {
    key: 'listVideoHighlight',
    title: 'Poin Video',
    description: 'Kelola poin atau highlight video profil.',
    icon: ListChecks,
  },
  {
    key: 'listStatistic',
    title: 'Statistik',
    description: 'Statistik perusahaan.',
    icon: ChartNoAxesColumnIncreasing,
  },
  {
    key: 'aboutIntro',
    title: 'Visi & Misi',
    description: 'Informasi pengenalan, visi & misi.',
    icon: FileText,
  },
  {
    key: 'listAbout',
    title: 'Tim Kami',
    description: 'Informasi anggota tim.',
    icon: Users,
  },
  {
    key: 'listFAQ',
    title: 'FAQ',
    description: 'Pertanyaan dan jawaban.',
    icon: MessageCircleQuestion,
  },
  {
    key: 'listJoinInvitation',
    title: 'Ajakan Bergabung',
    description: 'Bagian call to action (CTA).',
    icon: Megaphone,
  },
]

const emptyForm = { label: '', title: '', description: '', image_url: '', is_active: true }

export default function AboutManagementPage({ onNavigate, onSelectNav, role }) {
  const canManage = ['admin', 'super_admin'].includes(role)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [initialData, setInitialData] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [uploadError, setUploadError] = useState('')
  const fileInputRef = useRef(null)

  const loadBanner = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const record = await getPageBannerApi('tentang')
      if (record) {
        const payload = {
          label: record.label || record.subtitle || '',
          title: record.title || '',
          description: record.description || '',
          image_url: record.image_url || '',
          is_active: record.is_active !== undefined ? record.is_active : true,
        }
        setInitialData({ ...payload, isExisting: true })
        setForm(payload)
      } else {
        const fallback = DEFAULT_PAGE_BANNERS.tentang || emptyForm
        const payload = {
          label: fallback.label || '',
          title: fallback.title || '',
          description: fallback.description || '',
          image_url: fallback.image_url || '',
          is_active: true,
        }
        setInitialData({ ...payload, isExisting: false })
        setForm(payload)
      }
    } catch (err) {
      if (err?.response?.status === 404) {
        const fallback = DEFAULT_PAGE_BANNERS.tentang || emptyForm
        const payload = {
          label: fallback.label || '',
          title: fallback.title || '',
          description: fallback.description || '',
          image_url: fallback.image_url || '',
          is_active: true,
        }
        setInitialData({ ...payload, isExisting: false })
        setForm(payload)
      } else {
        setError(getPageBannerErrorMessage(err, 'Gagal memuat pengaturan Banner About.'))
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadBanner()
  }, [loadBanner])

  const handleFieldChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
  }

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || saving || uploading) return

    const validationErr = validateBannerImageFile(file)
    if (validationErr) {
      setUploadError(validationErr)
      return
    }

    setUploading(true)
    setUploadError('')
    setError('')
    try {
      const url = await uploadImageApi(file)
      if (!url) throw new Error('Backend tidak mengembalikan URL gambar.')
      handleFieldChange('image_url', url)
    } catch (err) {
      setUploadError(getPageBannerErrorMessage(err, 'Gagal mengunggah gambar.'))
    } finally {
      setUploading(false)
    }
  }

  const handleReset = () => {
    if (initialData) {
      setForm({ ...initialData })
      setErrors({})
      setError('')
      setUploadError('')
      setNotice('')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!canManage || saving || uploading) return

    const validationErrors = validatePageBannerForm({ ...form, page: 'tentang' })
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setSaving(true)
    setError('')
    setNotice('')

    const payload = {
      ...toPageBannerPayload(form),
      is_active: form.is_active,
    }

    try {
      if (initialData?.isExisting) {
        await updatePageBannerApi('tentang', payload)
      } else {
        await createPageBannerApi('tentang', payload)
      }
      setInitialData({ ...form, isExisting: true })
      setNotice('Perubahan Banner About berhasil disimpan.')
    } catch (err) {
      setError(getPageBannerErrorMessage(err, 'Gagal menyimpan Banner About.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="w-full space-y-6">
      {/* ── A. Header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-100 dark:border-slate-800">
        <div>
          <nav className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-slate-400 mb-1" aria-label="Breadcrumb">
            <button
              type="button"
              onClick={() => onSelectNav?.('dashboard')}
              className="hover:text-gray-900 dark:text-white transition-colors"
            >
              Dashboard
            </button>
            <ChevronRight size={12} className="text-gray-400 dark:text-slate-500" />
            <span className="text-gray-900 dark:text-white font-medium">About</span>
          </nav>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white tracking-tight">About</h1>
        </div>

        <button
          type="button"
          onClick={() => onNavigate?.('tentang')}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 dark:bg-slate-800 hover:text-gray-900 dark:text-white transition-colors shadow-xs self-start sm:self-auto cursor-pointer"
        >
          <ExternalLink size={14} className="text-gray-500 dark:text-slate-400" />
          <span>Lihat Halaman Publik</span>
        </button>
      </div>

      {/* ── B. Shortcut CRUD Cards (Grid 4x2 pada desktop) ────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {SHORTCUT_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectNav?.(item.key)}
              className="group relative flex flex-col justify-between p-4 bg-white dark:bg-slate-900 rounded-xl border border-gray-100 dark:border-slate-800 shadow-xs hover:border-sky-200 hover:shadow-sm transition-all duration-200 text-left cursor-pointer min-h-[128px]"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-9 h-9 rounded-lg bg-sky-50 dark:bg-slate-800 text-sky-600 dark:text-sky-400 flex items-center justify-center transition-colors group-hover:bg-sky-500 group-hover:text-white">
                    <Icon size={18} strokeWidth={2} />
                  </div>
                  <ChevronRight size={14} className="text-gray-300 group-hover:text-sky-500 transition-colors" />
                </div>
                <h2 className="text-sm font-semibold text-gray-900 dark:text-white group-hover:text-sky-600 transition-colors">
                  {item.title}
                </h2>
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </button>
          )
        })}
      </div>

      {/* ── C. Pengaturan Banner About ─────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-100 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Banner About</h2>
          {loading && (
            <span className="text-xs text-gray-400 dark:text-slate-500 flex items-center gap-1.5">
              <RefreshCw size={12} className="animate-spin" /> Memuat data...
            </span>
          )}
        </div>

        {notice && (
          <div className="mx-5 mt-4 p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 flex items-center gap-2.5 text-xs text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div className="mx-5 mt-4 p-3.5 rounded-lg bg-rose-50 border border-rose-100 flex items-center gap-2.5 text-xs text-rose-800">
            <AlertCircle size={16} className="text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-5 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Kolom Kiri: Upload & Preview Gambar */}
            <div className="lg:col-span-5 space-y-3.5">
              <label className="block text-xs font-semibold text-gray-700 dark:text-slate-200">Preview Gambar Banner</label>
              <div className="relative aspect-[16/9] w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 overflow-hidden flex items-center justify-center">
                {form.image_url ? (
                  <img
                    src={resolveImageUrl(form.image_url)}
                    alt="Banner Preview"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.onerror = null
                      e.target.src = 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1600&q=80'
                    }}
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-gray-400 dark:text-slate-500">
                    <ImageIcon size={32} strokeWidth={1.5} />
                    <span className="text-xs">Belum ada gambar</span>
                  </div>
                )}

                {uploading && (
                  <div className="absolute inset-0 bg-white dark:bg-slate-900/80 backdrop-blur-xs flex flex-col items-center justify-center gap-2">
                    <RefreshCw size={20} className="animate-spin text-sky-600" />
                    <span className="text-xs font-medium text-gray-700 dark:text-slate-200">Mengunggah gambar...</span>
                  </div>
                )}
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading || saving}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-sky-200 bg-sky-50 text-sky-700 text-xs font-semibold hover:bg-sky-100 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Upload size={14} />
                  <span>{form.image_url ? 'Ganti Gambar' : 'Pilih Gambar'}</span>
                </button>
              </div>

              <div className="text-[11px] text-gray-400 dark:text-slate-500 leading-relaxed">
                Format yang diperbolehkan: JPG, PNG, atau WEBP. Maksimal 5 MB.
              </div>

              {uploadError && (
                <p className="text-xs text-rose-600 leading-tight">{uploadError}</p>
              )}
              {errors.image_url && (
                <p className="text-xs text-rose-600 leading-tight">{errors.image_url}</p>
              )}
            </div>

            {/* Kolom Kanan: Form Field */}
            <div className="lg:col-span-7 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-slate-200 mb-1.5">
                  Label / Subtitle <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.label}
                  onChange={(e) => handleFieldChange('label', e.target.value)}
                  placeholder="Contoh: Siapa Kami — Sejak 2019"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 text-xs text-gray-900 dark:text-white placeholder:text-gray-400 dark:text-slate-500 focus:outline-hidden focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-colors"
                />
                {errors.label && <p className="text-xs text-rose-600 mt-1">{errors.label}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-slate-200 mb-1.5">
                  Judul Banner <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => handleFieldChange('title', e.target.value)}
                  placeholder="Contoh: Tentang Kami"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 text-xs text-gray-900 dark:text-white placeholder:text-gray-400 dark:text-slate-500 focus:outline-hidden focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-colors"
                />
                {errors.title && <p className="text-xs text-rose-600 mt-1">{errors.title}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-slate-200 mb-1.5">
                  Deskripsi Banner <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => handleFieldChange('description', e.target.value)}
                  placeholder="Deskripsi singkat mengenai ekosistem dan perusahaan..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 text-xs text-gray-900 dark:text-white placeholder:text-gray-400 dark:text-slate-500 focus:outline-hidden focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-colors resize-none"
                />
                {errors.description && <p className="text-xs text-rose-600 mt-1">{errors.description}</p>}
              </div>

              {/* Toggle Status Aktif/Nonaktif */}
              <div className="flex items-center justify-between pt-2">
                <div>
                  <span className="text-xs font-semibold text-gray-700 dark:text-slate-200">Status Banner</span>
                  <p className="text-[11px] text-gray-400 dark:text-slate-500">Aktifkan untuk menampilkan banner pada halaman Tentang.</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleFieldChange('is_active', !form.is_active)}
                  className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                    form.is_active ? 'bg-sky-600' : 'bg-gray-200'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white dark:bg-slate-900 shadow-xs ring-0 transition duration-200 ease-in-out ${
                      form.is_active ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Bagian Bawah: Aksi Simpan & Reset */}
          <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleReset}
              disabled={saving || uploading}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-semibold text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 dark:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw size={14} className="text-gray-500 dark:text-slate-400" />
              <span>Reset</span>
            </button>

            <button
              type="submit"
              disabled={saving || uploading || !canManage}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 text-xs font-semibold text-white hover:bg-sky-700 transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <Save size={14} />
              <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
