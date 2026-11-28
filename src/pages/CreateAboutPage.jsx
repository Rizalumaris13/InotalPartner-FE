import { useState, useEffect, useRef } from 'react'
import {
  Save,
  List,
  AlertCircle,
  CheckCircle2,
  ShieldAlert,
  Upload,
  Trash2,
  X,
} from 'lucide-react'
import {
  getAboutSettingApi,
  saveAboutSettingApi,
  getTeamMembersApi,
  getTeamMemberByIdApi,
  createTeamMemberApi,
  updateTeamMemberApi,
  uploadImageApi,
} from '../api/about'
import { useAuth } from '../hooks/useAuth'
import { availableMemberOrders, toMemberDraft } from '../utils/editorDrafts'

export default function CreateAboutPage({
  editingMember = null,
  onFinishEdit,
  onCancelEdit,
  onOpenList,
}) {
  const { role, user } = useAuth()
  const currentRole = (typeof user?.role === 'object' ? user?.role?.name : user?.role) || role || ''
  const isAdmin = currentRole === 'admin' || currentRole === 'super_admin'

  const [titleDraft, setTitleDraft] = useState({ teamTitle: '', isActive: true })
  const { teamTitle, isActive } = titleDraft
  const [loadingTitle, setLoadingTitle] = useState(true)
  const [savingTitle, setSavingTitle] = useState(false)
  const [titleSuccess, setTitleSuccess] = useState('')
  const [titleError, setTitleError] = useState('')

  const [memberEditor, setMemberEditor] = useState(() => ({
    source: editingMember,
    record: editingMember,
    draft: toMemberDraft(editingMember, 1),
  }))
  const currentEditingMember = memberEditor.record
  const isEditing = !!currentEditingMember
  const {
    name: memberName,
    position: memberPosition,
    displayOrder: memberOrder,
    isActive: memberIsActive,
    photoUrl: memberPhotoUrl,
    imageFile: memberImageFile,
    imagePreview: memberImagePreview,
  } = memberEditor.draft
  const memberSectionRef = useRef(null)
  const fileInputRef = useRef(null)
  const [existingMembers, setExistingMembers] = useState([])
  const [savingMember, setSavingMember] = useState(false)
  const [uploadingMember, setUploadingMember] = useState(false)
  const [memberSuccess, setMemberSuccess] = useState('')
  const [memberError, setMemberError] = useState('')

  if (memberEditor.source !== editingMember) {
    setMemberEditor({
      source: editingMember,
      record: editingMember,
      // Clearing the prop only leaves edit mode; cancel/save own the full reset.
      draft: editingMember ? toMemberDraft(editingMember, 1) : memberEditor.draft,
    })
    if (editingMember) setMemberError('')
  }

  const updateTitleDraft = (changes) => setTitleDraft((previous) => ({ ...previous, ...changes }))
  const updateMemberDraft = (changes) => setMemberEditor((previous) => ({
    ...previous,
    draft: { ...previous.draft, ...changes },
  }))

  useEffect(() => {
    if (!editingMember || !isEditing) return
    let cancelled = false
    const scrollTimeout = setTimeout(() => {
      memberSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 100)

    if (editingMember.id) {
      getTeamMemberByIdApi(editingMember.id)
        .then((fresh) => {
          if (!cancelled && fresh) {
            setMemberEditor((previous) => ({
              ...previous,
              record: fresh,
              // A pending detail response replaces fields, not a selected upload.
              draft: { ...toMemberDraft(fresh, 1), imageFile: previous.draft.imageFile },
            }))
          }
        })
        .catch((err) => {
          console.warn('Gagal fetch data anggota terbaru:', err)
        })
    }
    return () => {
      cancelled = true
      clearTimeout(scrollTimeout)
    }
  }, [editingMember, isEditing])

  // Member selection never reloads the independent title draft.
  useEffect(() => {
    let cancelled = false
    const loadTitle = async () => {
      try {
        const setting = await getAboutSettingApi()
        if (!cancelled && setting) {
          setTitleDraft({
            teamTitle: setting.team_title || '',
            isActive: setting.is_active !== undefined ? setting.is_active : true,
          })
        }
        // Null means no configuration: leave the empty title ready to create.
      } catch (err) {
        if (!cancelled) {
          const status = err.response?.status
          if (status === 401) {
            setTitleError('Sesi login telah habis. Silakan login ulang untuk mengelola judul About.')
          } else if (status === 403) {
            setTitleError('Anda tidak memiliki izin untuk mengelola judul About.')
          } else {
            setTitleError(err.response?.data?.message || 'Gagal mengambil konfigurasi judul.')
          }
        }
      } finally {
        if (!cancelled) setLoadingTitle(false)
      }
    }
    loadTitle()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (loadingTitle) return
    let cancelled = false
    getTeamMembersApi()
      .then((members) => {
        if (cancelled) return
        const list = Array.isArray(members) ? members : []
        setExistingMembers(list)
        // Check the current editor, not the edit prop captured at mount.
        setMemberEditor((previous) => previous.record ? previous : {
          ...previous,
          draft: { ...previous.draft, displayOrder: availableMemberOrders(list, 1)[0] },
        })
      })
      .catch((err) => {
        console.warn('Gagal mengambil daftar anggota tim:', err)
      })
    return () => {
      cancelled = true
    }
  }, [loadingTitle])

  // Cleanup blob preview saat unmount
  useEffect(() => {
    return () => {
      if (memberImagePreview && memberImagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(memberImagePreview)
      }
    }
  }, [memberImagePreview])

  if (!isAdmin) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="max-w-md rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/40 p-8 text-center">
          <ShieldAlert size={42} className="mx-auto mb-4 text-red-500" />
          <h2 className="text-lg font-bold text-red-700 dark:text-red-300">Akses Ditolak</h2>
          <p className="mt-2 text-sm text-red-600">
            Hanya admin dan super_admin yang dapat mengakses fitur pengelolaan About.
          </p>
        </div>
      </div>
    )
  }

  const handleSaveTitle = async (e) => {
    e.preventDefault()
    setTitleError('')
    setTitleSuccess('')

    setSavingTitle(true)
    try {
      const trimmedTeam = teamTitle.trim()
      const payload = {
        team_title: trimmedTeam,
        is_active: isActive,
      }
      const updated = await saveAboutSettingApi(payload)
      if (updated) {
        setTitleDraft({
          teamTitle: updated.team_title !== undefined ? updated.team_title : trimmedTeam,
          isActive: updated.is_active !== undefined ? updated.is_active : true,
        })
      } else {
        setTitleDraft((previous) => ({ ...previous, teamTitle: trimmedTeam }))
      }
      setTitleSuccess('Pengaturan judul Tim Kami berhasil disimpan!')
      setTimeout(() => setTitleSuccess(''), 4000)
    } catch (err) {
      const status = err.response?.status
      const serverMsg = err.response?.data?.message
      if (status === 401) {
        setTitleError('Sesi login telah habis. Silakan login ulang.')
      } else if (status === 403) {
        setTitleError('Anda tidak memiliki izin untuk mengubah judul Tim Kami.')
      } else {
        setTitleError(serverMsg || 'Gagal menyimpan pengaturan judul.')
      }
    } finally {
      setSavingTitle(false)
    }
  }

  const handleImageChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      setMemberError('Format file tidak didukung. Gunakan file JPEG, PNG, atau WEBP.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setMemberError('Ukuran file foto melebihi 5MB.')
      return
    }

    setMemberError('')
    if (memberImagePreview && memberImagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(memberImagePreview)
    }

    updateMemberDraft({ imageFile: file, imagePreview: URL.createObjectURL(file), photoUrl: '' })
  }

  const handleRemoveImage = () => {
    if (memberImagePreview && memberImagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(memberImagePreview)
    }
    updateMemberDraft({ imageFile: null, imagePreview: '', photoUrl: '' })
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // Cek duplikasi nomor urut secara realtime dengan data anggota AKTIF di database (kecualikan anggota yang sedang diedit)
  const orderNumber = parseInt(memberOrder, 10)
  const duplicateOrderMember =
    !isNaN(orderNumber) &&
    existingMembers.find((m) => {
      // Hanya anggota berstatus Aktif yang memblokir nomor urut
      if (!m.is_active) {
        return false
      }
      if (currentEditingMember && m.id === currentEditingMember.id) {
        return false
      }
      return m.display_order === orderNumber
    })

  const resetMember = (displayOrder) => {
    if (memberImagePreview?.startsWith('blob:')) URL.revokeObjectURL(memberImagePreview)
    if (fileInputRef.current) fileInputRef.current.value = ''
    setMemberEditor((previous) => ({
      ...previous,
      record: null,
      draft: toMemberDraft(null, displayOrder ?? previous.draft.displayOrder),
    }))
  }

  const handleCancelEdit = () => {
    resetMember(availableMemberOrders(existingMembers, 1)[0])
    setMemberError('')
    onCancelEdit?.()
  }

  const handleSaveMember = async (e) => {
    e.preventDefault()
    setMemberError('')
    setMemberSuccess('')

    // 1. Validasi Nama
    const trimmedName = memberName.trim()
    if (!trimmedName) {
      setMemberError('Nama anggota tim wajib diisi.')
      return
    }

    // 2. Validasi Urutan Tampil
    if (isNaN(orderNumber) || orderNumber < 0) {
      setMemberError('Urutan tampil harus berupa angka dan tidak boleh bernilai negatif.')
      return
    }

    if (duplicateOrderMember) {
      setMemberError(
        `Nomor urut tampil ${orderNumber} sudah digunakan oleh anggota aktif "${duplicateOrderMember.name || 'anggota lain'}". Silakan gunakan nomor urut lain.`
      )
      return
    }

    setSavingMember(true)
    let finalPhotoUrl = memberPhotoUrl

    // 3. Upload file foto jika dipilih file baru
    if (memberImageFile) {
      setUploadingMember(true)
      try {
        const uploadRes = await uploadImageApi(memberImageFile)
        // The API does not enforce URL type; retain legacy object compatibility.
        let uploadedUrl = ''
        if (typeof uploadRes === 'string') {
          uploadedUrl = uploadRes.trim()
        } else if (uploadRes && typeof uploadRes === 'object') {
          uploadedUrl =
            uploadRes.url ||
            uploadRes.data?.url ||
            uploadRes.image_url ||
            uploadRes.file_url ||
            ''
        }

        if (!uploadedUrl) {
          throw new Error('Gagal mendapatkan URL foto dari server.')
        }

        finalPhotoUrl = uploadedUrl
      } catch (uploadErr) {
        setMemberError(
          uploadErr.response?.data?.message ||
            uploadErr.message ||
            'Gagal mengunggah foto anggota. Periksa ukuran dan format gambar.'
        )
        setSavingMember(false)
        setUploadingMember(false)
        return
      } finally {
        setUploadingMember(false)
      }
    }

    // 4. Kirim request penambahan atau update anggota tim
    try {
      const payload = {
        name: trimmedName,
        position: memberPosition.trim(),
        photo_url: finalPhotoUrl || '',
        display_order: orderNumber,
        is_active: memberIsActive,
      }

      if (currentEditingMember && currentEditingMember.id) {
        await updateTeamMemberApi(currentEditingMember.id, payload)
        setMemberSuccess(
          `Perubahan data anggota tim "${trimmedName}" berhasil disimpan!`
        )
      } else {
        await createTeamMemberApi(payload)
        setMemberSuccess(
          `Anggota tim "${trimmedName}" berhasil ditambahkan dengan status ${
            memberIsActive ? 'Aktif' : 'Tidak Aktif'
          }!`
        )
      }
      setTimeout(() => setMemberSuccess(''), 5000)

      // Kosongkan form agar siap untuk input anggota berikutnya
      resetMember()

      // Refresh data anggota tersimpan untuk alokasi nomor urut baru yang otomatis unik
      try {
        const updatedMembers = await getTeamMembersApi()
        const list = Array.isArray(updatedMembers) ? updatedMembers : []
        setExistingMembers(list)
        updateMemberDraft({ displayOrder: availableMemberOrders(list, 1)[0] })
      } catch (err) {
        console.warn('Gagal memperbarui daftar anggota; urutan berikutnya memakai urutan sebelumnya:', err)
        setMemberEditor((previous) => ({
          ...previous,
          draft: { ...previous.draft, displayOrder: (parseInt(previous.draft.displayOrder, 10) || 1) + 1 },
        }))
      }

      if (currentEditingMember) {
        onFinishEdit?.()
      }
    } catch (saveErr) {
      const errMsg =
        saveErr.response?.data?.message ||
        saveErr.message ||
        'Gagal menyimpan data anggota tim.'
      setMemberError(errMsg)
    } finally {
      setSavingMember(false)
    }
  }

  return (
    <div className="flex flex-col pb-12">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            Tim Kami
          </h1>
        </div>

        {onOpenList && (
          <button
            type="button"
            onClick={onOpenList}
            className="flex items-center justify-center gap-2 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-slate-200 transition hover:bg-gray-50 dark:hover:bg-slate-800 dark:bg-slate-800 self-start sm:self-auto shadow-sm"
          >
            <List size={17} />
            Lihat List About
          </button>
        )}
      </div>

      <section className="mb-8 rounded-xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
        <div className="mb-5">
          <h2 className="text-base font-bold text-gray-900 dark:text-white">
            Pengaturan Judul
          </h2>
        </div>

        {titleSuccess && (
          <div className="mb-4 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/40 p-3.5 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            <span>{titleSuccess}</span>
          </div>
        )}

        {titleError && (
          <div className="mb-4 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/40 p-3.5 text-xs text-red-700 dark:text-red-300 flex items-center gap-2.5">
            <AlertCircle size={16} className="text-red-500 shrink-0" />
            <span>{titleError}</span>
          </div>
        )}

        <form onSubmit={handleSaveTitle} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-slate-200">
              Judul Section Tim Kami
            </label>
            <input
              type="text"
              value={teamTitle}
              onChange={(e) => updateTitleDraft({ teamTitle: e.target.value })}
              placeholder="Orang-orang di Balik Ekosistem Ini."
              disabled={loadingTitle}
              className="w-full rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100 disabled:bg-gray-50 dark:bg-slate-800"
            />
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <label className="inline-flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => updateTitleDraft({ isActive: e.target.checked })}
                className="w-4 h-4 rounded border-gray-300 text-sky-500 focus:ring-sky-400"
              />
              <span className="text-sm font-medium text-gray-700 dark:text-slate-200">
                Aktifkan konfigurasi judul ini di publik
              </span>
            </label>

            <button
              type="submit"
              disabled={savingTitle || loadingTitle}
              className="flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-600 disabled:opacity-50"
            >
              {savingTitle ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save size={16} />
                  Simpan Judul
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      <section
        ref={memberSectionRef}
        className="rounded-xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm"
      >
        <div className="mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-gray-100 dark:border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                {isEditing ? 'Edit Anggota Tim' : 'Tambah Anggota Tim'}
              </h2>
            </div>
          </div>

          {isEditing && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="self-start sm:self-auto flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-gray-700 dark:text-slate-200 transition hover:bg-gray-50 dark:hover:bg-slate-800 dark:bg-slate-800 shadow-xs cursor-pointer"
            >
              <X size={14} />
              Batal Edit
            </button>
          )}
        </div>

        {memberSuccess && (
          <div className="mb-5 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50 dark:bg-emerald-950/40 p-3.5 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            <span>{memberSuccess}</span>
          </div>
        )}

        {memberError && (
          <div className="mb-5 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/40 p-3.5 text-xs text-red-700 dark:text-red-300 flex items-start gap-2.5">
            <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
            <div>
              <strong>Gagal menyimpan: </strong>
              <span>{memberError}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleSaveMember}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-slate-200">
                  Nama Anggota <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={memberName}
                  onChange={(e) => updateMemberDraft({ name: e.target.value })}
                  placeholder="Contoh: Dr. Budi Santoso"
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
                  value={memberPosition}
                  onChange={(e) => updateMemberDraft({ position: e.target.value })}
                  placeholder="Contoh: Chief Executive Officer / Founder"
                  className="w-full rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </div>

              <div>
                <label htmlFor="status-anggota" className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-slate-200">
                  Status Anggota
                </label>
                <div className="flex items-center gap-3 mt-2">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      id="status-anggota"
                      type="checkbox"
                      checked={memberIsActive}
                      onChange={(e) => updateMemberDraft({ isActive: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white dark:bg-slate-900 after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500" />
                  </label>
                  <span className="text-xs font-semibold text-gray-700 dark:text-slate-200">
                    {memberIsActive ? 'Aktif (Tampil di Publik)' : 'Tidak Aktif (Tidak Ditampilkan)'}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-gray-400 dark:text-slate-500">
                  {memberIsActive
                    ? 'Aktif: anggota akan ditampilkan pada halaman publik Tentang Kami.'
                    : 'Tidak Aktif: anggota tetap tersimpan di database, tetapi tidak ditampilkan pada halaman publik.'}
                </p>
              </div>

              {/* Urutan Tampil */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-700 dark:text-slate-200">
                  Urutan Tampil <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={memberOrder}
                  onChange={(e) => updateMemberDraft({ displayOrder: e.target.value })}
                  className={`w-full rounded-lg border px-4 py-2.5 text-sm outline-none transition ${
                    duplicateOrderMember
                      ? 'border-red-300 bg-red-50 dark:bg-red-950/40/30 text-red-900 focus:border-red-500 focus:ring-2 focus:ring-red-100'
                      : 'border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-100'
                  }`}
                  required
                />
                {duplicateOrderMember ? (
                  <p className="mt-1 text-xs text-red-600 font-medium flex items-center gap-1">
                    <AlertCircle size={12} className="shrink-0" />
                    Nomor urut {memberOrder} sudah digunakan oleh anggota aktif{' '}
                    <span className="font-semibold">{duplicateOrderMember.name || 'anggota lain'}</span>.
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-gray-400 dark:text-slate-500">
                    Menentukan urutan kemunculan di halaman publik (nomor urut kecil tampil lebih awal).
                  </p>
                )}
              </div>
            </div>

            {/* Kolom Kanan: Foto Anggota & Preview Utuh (5 cols) */}
            <div className="lg:col-span-5">
              <div className="w-[230px] mx-auto lg:ml-auto lg:mr-0 space-y-2.5">
                <label className="block text-xs font-semibold text-gray-700 dark:text-slate-200">
                  Foto Anggota
                </label>
                {memberImagePreview ? (
                  <>
                    <div className="w-full aspect-[3/4] relative overflow-hidden rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-center p-2.5 shadow-inner">
                      <img
                        src={memberImagePreview}
                        alt="Preview Foto Anggota"
                        className="h-full w-full object-contain rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="absolute right-2 top-2 rounded-lg bg-white dark:bg-slate-900/95 p-1.5 text-red-500 shadow-md backdrop-blur-xs transition hover:bg-white dark:bg-slate-900 hover:text-red-700 dark:text-red-300"
                        title="Hapus foto"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 px-3 text-xs font-semibold text-gray-700 dark:text-slate-200 shadow-2xs transition hover:bg-gray-50 dark:hover:bg-slate-800 dark:bg-slate-800 hover:text-gray-900 dark:text-white"
                      >
                        <Upload size={14} />
                        Ganti Foto
                      </button>
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/40 py-2 px-3 text-xs font-semibold text-red-600 transition hover:bg-red-100"
                      >
                        <Trash2 size={14} />
                        Hapus
                      </button>
                    </div>

                    {memberImageFile && (
                      <p className="truncate text-[11px] text-gray-500 dark:text-slate-400 px-1">
                        File baru: <span className="font-medium text-gray-700 dark:text-slate-200">{memberImageFile.name}</span>
                      </p>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full aspect-[3/4] flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/60 p-4 transition hover:border-sky-400 hover:bg-sky-50/40"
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
                      Foto akan ditampilkan utuh tanpa terpotong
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

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-gray-100 dark:border-slate-800 pt-4">
            {isEditing && (
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={savingMember || uploadingMember}
                className="flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white dark:bg-slate-900 px-5 py-2.5 text-sm font-semibold text-gray-700 dark:text-slate-200 transition hover:bg-gray-50 dark:hover:bg-slate-800 dark:bg-slate-800 hover:text-gray-900 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed shadow-xs cursor-pointer"
              >
                <X size={16} />
                <span>Batal</span>
              </button>
            )}

            <button
              type="submit"
              disabled={savingMember || uploadingMember}
              className={`flex items-center gap-2 rounded-lg px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
                isEditing
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-sky-500 hover:bg-sky-600'
              }`}
            >
              {savingMember || uploadingMember ? (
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
