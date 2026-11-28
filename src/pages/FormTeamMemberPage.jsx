import { useState, useEffect, useRef } from 'react'
import {
  Upload,
  Trash2,
  List,
  ShieldAlert,
  AlertCircle,
  Save,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react'
import {
  getTeamMemberByIdApi,
  getTeamMembersApi,
  createTeamMemberApi,
  updateTeamMemberApi,
  uploadImageApi,
} from '../api/about'
import { useAuth } from '../hooks/useAuth'
import { toMemberDraft } from '../utils/editorDrafts'

export default function FormTeamMemberPage({
  editingMember = null,
  onFinish,
  onOpenList,
}) {
  const { role, user } = useAuth()
  const currentRole = (typeof user?.role === 'object' ? user?.role?.name : user?.role) || role || ''
  const isAdmin = currentRole === 'admin' || currentRole === 'super_admin'

  const isEditing = !!editingMember

  const [source, setSource] = useState(editingMember)
  const [draft, setDraft] = useState(() => toMemberDraft(editingMember, 1))
  const {
    name,
    position,
    displayOrder,
    isActive,
    photoUrl,
    imageFile,
    imagePreview,
  } = draft

  const fileInputRef = useRef(null)
  const [loading, setLoading] = useState(isEditing)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [existingMembers, setExistingMembers] = useState([])

  if (source !== editingMember) {
    setSource(editingMember)
    setDraft(toMemberDraft(editingMember, 1))
    setLoading(isEditing)
    setError('')
    setSuccessMsg('')
  }

  const updateDraft = (changes) => setDraft((prev) => ({ ...prev, ...changes }))

  // Load existing members & detail jika sedang edit
  useEffect(() => {
    let cancelled = false

    const loadData = async () => {
      try {
        const all = await getTeamMembersApi()
        if (cancelled) return
        const membersList = Array.isArray(all) ? all : []
        setExistingMembers(membersList)

        if (isEditing && editingMember) {
          let memberData = editingMember
          if (editingMember.id) {
            try {
              const fetched = await getTeamMemberByIdApi(editingMember.id)
              if (fetched) memberData = fetched
            } catch (fetchErr) {
              console.warn('Gagal fetch detail anggota, menggunakan props:', fetchErr)
            }
          }
          if (!cancelled) {
            setDraft(toMemberDraft(memberData, 1))
          }
        } else if (!isEditing) {
          // Cari urutan default berikutnya untuk anggota baru
          const activeOrders = new Set(
            membersList.filter((m) => m.is_active).map((m) => m.display_order)
          )
          let nextOrder = 1
          while (activeOrders.has(nextOrder)) {
            nextOrder++
          }
          if (!cancelled) {
            setDraft((prev) => ({ ...prev, displayOrder: nextOrder }))
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Gagal memuat data anggota tim.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadData()
    return () => {
      cancelled = true
    }
  }, [editingMember, isEditing])

  if (!isAdmin) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="max-w-md rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/40 p-8 text-center">
          <ShieldAlert size={42} className="mx-auto mb-4 text-red-500" />
          <h2 className="text-lg font-bold text-red-700 dark:text-red-300">Akses Ditolak</h2>
          <p className="mt-2 text-sm text-red-600">
            Hanya admin dan super_admin yang dapat mengelola data anggota tim.
          </p>
        </div>
      </div>
    )
  }

  const handleImageChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert('File harus berupa gambar (PNG, JPG, atau WEBP).')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Ukuran gambar maksimal 5MB.')
      return
    }

    if (imagePreview?.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview)
    }

    updateDraft({ imageFile: file, imagePreview: URL.createObjectURL(file) })
    if (error) setError('')
  }

  const handleRemoveImage = () => {
    if (imagePreview?.startsWith('blob:')) {
      URL.revokeObjectURL(imagePreview)
    }
    updateDraft({ imageFile: null, imagePreview: '', photoUrl: '' })
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async (e) => {
    e?.preventDefault()
    setError('')
    setSuccessMsg('')

    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('Nama anggota tidak boleh kosong.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    const orderNum = parseInt(displayOrder, 10)
    if (isNaN(orderNum) || orderNum < 0) {
      setError('Urutan tampil tidak boleh bernilai negatif.')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    // Validasi keunikan urutan terhadap anggota aktif lain
    let currentMembers = existingMembers
    try {
      const fresh = await getTeamMembersApi()
      if (Array.isArray(fresh)) {
        currentMembers = fresh
        setExistingMembers(fresh)
      }
    } catch (err) {
      console.warn('Gagal memperbarui daftar anggota; validasi urutan memakai data tersimpan:', err)
    }

    const duplicate = currentMembers.find(
      (m) => m.is_active && m.display_order === orderNum && m.id !== editingMember?.id
    )
    if (duplicate) {
      setError(
        `Nomor urut tampil ${orderNum} sudah digunakan oleh anggota aktif "${duplicate.name || 'lain'}". Silakan pilih nomor urut lain.`
      )
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    setSaving(true)
    try {
      let finalPhotoUrl = photoUrl
      if (imageFile) {
        setUploading(true)
        try {
          finalPhotoUrl = await uploadImageApi(imageFile)
        } catch (uploadErr) {
          throw new Error(
            uploadErr.response?.data?.message || 'Gagal mengunggah foto anggota.',
            { cause: uploadErr }
          )
        } finally {
          setUploading(false)
        }
      }

      const payload = {
        name: trimmedName,
        position: position.trim(),
        photo_url: finalPhotoUrl || '',
        display_order: orderNum,
        is_active: Boolean(isActive),
      }

      if (isEditing && editingMember?.id) {
        await updateTeamMemberApi(editingMember.id, payload)
        setSuccessMsg('Data anggota tim berhasil diperbarui.')
      } else {
        await createTeamMemberApi(payload)
        setSuccessMsg('Anggota tim baru berhasil ditambahkan.')
      }

      setTimeout(() => {
        onFinish?.()
      }, 500)
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Terjadi kesalahan saat menyimpan data anggota tim.'
      )
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setSaving(false)
      setUploading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-500" />
      </div>
    )
  }

  const orderNumVal = parseInt(displayOrder, 10)
  const duplicateMember = !isNaN(orderNumVal)
    ? existingMembers.find(
        (m) => m.is_active && m.display_order === orderNumVal && m.id !== editingMember?.id
      )
    : null

  return (
    <div className="flex flex-col pb-12">
      {/* Header Halaman */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-gray-400 dark:text-slate-500 mb-1.5">
            <span>About</span>
            <ChevronRight size={12} />
            <span className="text-gray-700 dark:text-slate-200 font-medium">
              {isEditing ? 'Edit Anggota Tim' : 'Tambah Anggota Tim'}
            </span>
          </div>
          <h1 className="text-xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            {isEditing ? 'Edit Anggota Tim' : 'Tambah Anggota Tim'}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
            {isEditing
              ? 'Perbarui profil, jabatan, foto, dan urutan tampil anggota tim.'
              : 'Isi formulir untuk menambahkan satu anggota tim baru ke dalam ekosistem Inotal.'}
          </p>
        </div>

        {onOpenList && (
          <button
            type="button"
            onClick={onOpenList}
            className="flex items-center justify-center gap-2 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-slate-200 transition hover:bg-gray-50 dark:hover:bg-slate-800 dark:bg-slate-800 self-start sm:self-auto shadow-sm cursor-pointer"
          >
            <List size={17} />
            Lihat List Tim Kami
          </button>
        )}
      </div>

      {/* Pesan Sukses */}
      {successMsg && (
        <div className="mb-6 rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-sm text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Pesan Error */}
      {error && (
        <div className="mb-6 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-700 dark:text-red-300 flex items-start gap-2.5">
          <AlertCircle size={18} className="text-red-500 shrink-0 mt-0.5" />
          <div>
            <strong>Error: </strong>
            <span>{error}</span>
          </div>
        </div>
      )}

      {/* Single Member Form Container */}
      <section className="rounded-xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Kolom Kiri: Informasi Anggota (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-slate-200">
                  Nama Anggota <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => updateDraft({ name: e.target.value })}
                  placeholder="Contoh: Dr. Budi Santoso, M.Kom"
                  className="w-full rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-slate-200">
                  Jabatan / Posisi
                </label>
                <input
                  type="text"
                  value={position}
                  onChange={(e) => updateDraft({ position: e.target.value })}
                  placeholder="Contoh: Chief Executive Officer"
                  className="w-full rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-slate-200">
                  Urutan Tampil <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={displayOrder}
                  onChange={(e) => updateDraft({ displayOrder: e.target.value })}
                  className={`w-full rounded-lg border px-4 py-2.5 text-sm outline-none transition ${
                    duplicateMember
                      ? 'border-red-300 bg-red-50 dark:bg-red-950/40/30 text-red-900 focus:border-red-500 focus:ring-2 focus:ring-red-100'
                      : 'border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-100'
                  }`}
                  required
                />
                {duplicateMember ? (
                  <p className="mt-1 text-xs text-red-600 font-medium flex items-center gap-1">
                    <AlertCircle size={12} className="shrink-0" />
                    Nomor urut {displayOrder} sudah digunakan oleh anggota aktif{' '}
                    <span className="font-semibold">{duplicateMember.name || 'anggota lain'}</span>.
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-gray-400 dark:text-slate-500">
                    Menentukan urutan kemunculan di halaman publik (nomor urut kecil tampil lebih awal).
                  </p>
                )}
              </div>

              <div className="pt-2">
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-slate-200">
                  Status Anggota
                </label>
                <select
                  value={isActive ? 'active' : 'inactive'}
                  onChange={(e) => updateDraft({ isActive: e.target.value === 'active' })}
                  className="w-full rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-gray-800 dark:text-slate-100 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100 cursor-pointer"
                >
                  <option value="active">Aktif</option>
                  <option value="inactive">Tidak Aktif</option>
                </select>
                <p className="mt-1.5 text-[11px] text-gray-400 dark:text-slate-500">
                  {isActive
                    ? 'Aktif: anggota ditampilkan pada halaman Tentang Kami publik.'
                    : 'Tidak Aktif: anggota tetap tersimpan di database, tetapi tidak ditampilkan pada halaman publik.'}
                </p>
              </div>
            </div>

            {/* Kolom Kanan: Upload & Preview Foto (5 cols) */}
            <div className="lg:col-span-5">
              <div className="w-[230px] mx-auto lg:ml-auto lg:mr-0 space-y-2.5">
                <label className="block text-xs font-semibold text-gray-700 dark:text-slate-200">
                  Foto Anggota
                </label>

                {imagePreview ? (
                  <>
                    <div className="w-full aspect-[3/4] relative overflow-hidden rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center p-2.5 shadow-inner">
                      <img
                        src={imagePreview}
                        alt="Preview Foto Anggota"
                        className="h-full w-full object-contain rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="absolute right-2 top-2 rounded-lg bg-white dark:bg-slate-900/95 p-1.5 text-red-500 shadow-md backdrop-blur-xs transition hover:bg-white dark:bg-slate-900 hover:text-red-700 dark:text-red-300 cursor-pointer"
                        title="Hapus foto"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 px-3 text-xs font-semibold text-gray-700 dark:text-slate-200 shadow-2xs transition hover:bg-gray-50 dark:hover:bg-slate-800 dark:bg-slate-800 hover:text-gray-900 dark:text-white cursor-pointer"
                      >
                        <Upload size={14} />
                        Ganti Foto
                      </button>
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/40 py-2 px-3 text-xs font-semibold text-red-600 transition hover:bg-red-100 cursor-pointer"
                      >
                        <Trash2 size={14} />
                        Hapus
                      </button>
                    </div>

                    {imageFile && (
                      <p className="truncate text-[11px] text-gray-500 dark:text-slate-400 px-1">
                        File baru: <span className="font-medium text-gray-700 dark:text-slate-200">{imageFile.name}</span>
                      </p>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full aspect-[3/4] flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/60 p-4 transition hover:border-sky-400 hover:bg-sky-50/40 cursor-pointer"
                  >
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white dark:bg-slate-900 text-sky-500 shadow-xs">
                      <Upload size={20} />
                    </div>
                    <p className="text-xs font-semibold text-gray-700 dark:text-slate-200">
                      Upload Foto Anggota
                    </p>
                    <p className="mt-1 text-[11px] text-gray-400 dark:text-slate-500">
                      PNG, JPG, WEBP — Maks. 5MB
                    </p>
                    <p className="mt-2 text-[10px] text-sky-600 bg-sky-50 px-2 py-0.5 rounded-md font-medium">
                      Foto ditampilkan utuh tanpa terpotong
                    </p>
                  </button>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </div>
            </div>
          </div>

          {/* Tombol Aksi Bawah */}
          <div className="mt-8 flex items-center justify-end gap-3 border-t border-gray-100 dark:border-slate-800 pt-5">
            {onOpenList && (
              <button
                type="button"
                onClick={onOpenList}
                disabled={saving || uploading}
                className="flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white dark:bg-slate-900 px-5 py-2.5 text-sm font-semibold text-gray-700 dark:text-slate-200 transition hover:bg-gray-50 dark:hover:bg-slate-800 dark:bg-slate-800 hover:text-gray-900 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed shadow-xs cursor-pointer"
              >
                Batal
              </button>
            )}

            <button
              type="submit"
              disabled={saving || uploading}
              className={`flex items-center gap-2 rounded-lg px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
                isEditing
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-sky-500 hover:bg-sky-600'
              }`}
            >
              {saving || uploading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>
                    {isEditing ? 'Menyimpan Perubahan...' : 'Menyimpan Anggota...'}
                  </span>
                </>
              ) : (
                <>
                  <Save size={16} />
                  <span>
                    {isEditing ? 'Simpan Perubahan' : 'Simpan Anggota Tim'}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
