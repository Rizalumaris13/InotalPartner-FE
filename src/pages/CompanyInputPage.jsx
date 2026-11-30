import { useState, useEffect, useCallback } from 'react'
import { AlertCircle, ArrowRight, Building2, RefreshCw } from 'lucide-react'
import CompanyForm from '../components/CompanyForm'
import CompanyOpportunityList from '../components/CompanyOpportunityList'
import { COMPANY_MENUS, COMPANY_ROLES } from '../data/companyInputs'
import { emptyCompanyDraft } from '../utils/companyInputs'
import { useFeedback } from '../hooks/useFeedback'
import { getMyCompanyApi } from '../api/profile'
import {
  getCompanyCollaborationsApi,
  createCompanyCollaborationApi,
  updateCompanyCollaborationApi,
  deleteCompanyCollaborationApi,
  submitCompanyCollaborationApi,
  fromCollaborationRecord,
} from '../api/companyCollaborations'
import {
  getCompanyProjectsApi,
  createCompanyProjectApi,
  updateCompanyProjectApi,
  deleteCompanyProjectApi,
  submitCompanyProjectApi,
  fromProjectRecord,
} from '../api/companyProjects'
import {
  getCompanyInvestmentsApi,
  createCompanyInvestmentApi,
  updateCompanyInvestmentApi,
  deleteCompanyInvestmentApi,
  submitCompanyInvestmentApi,
  fromInvestmentRecord,
} from '../api/companyInvestments'
import {
  getCompanyJobVacanciesApi,
  createCompanyJobVacancyApi,
  updateCompanyJobVacancyApi,
  deleteCompanyJobVacancyApi,
  submitCompanyJobVacancyApi,
  fromJobVacancyRecord,
} from '../api/companyJobVacancies'
import {
  getCompanyInternshipsApi,
  createCompanyInternshipApi,
  updateCompanyInternshipApi,
  deleteCompanyInternshipApi,
  submitCompanyInternshipApi,
  fromInternshipRecord,
} from '../api/companyInternships'

const emptyState = () => ({ status: 'list', editingId: null, notice: '' })

export default function CompanyInputPage({ activeNav, role, onNavigateProfile, initialView }) {
  const currentRole = typeof role === 'object' ? role?.name : role
  const menu = COMPANY_MENUS.find((item) => item.key === activeNav)
  const { notify, feedback } = useFeedback()

  // ID detail yang dibuka langsung (misal dari notifikasi: tampilan seperti tombol ikon mata)
  const [initialDetailId, setInitialDetailId] = useState(null)

  // Jika ada initialView (dari klik notifikasi), set ID detail untuk membuka pop-up / detail view
  useEffect(() => {
    if (initialView?.key && initialView?.id && initialView.key === activeNav) {
      setInitialDetailId(String(initialView.id))
      // Pastikan tampilan berada di list agar dialog detail (ikon mata) dapat dimunculkan di atasnya
      setViews((current) => ({
        ...current,
        [initialView.key]: { status: 'list', editingId: null, notice: '' },
      }))
    }
  }, [initialView?.key, initialView?.id, activeNav])

  // Local state untuk menu non-API (magang, investasi, lowongan)
  const [localEntries, setLocalEntries] = useState({})
  const [views, setViews] = useState({})

  // State profil perusahaan akun
  const [companyProfile, setCompanyProfile] = useState(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState('')

  // State khusus companyCollaborations yang terintegrasi backend
  const [collabEntries, setCollabEntries] = useState([])
  const [collabLoading, setCollabLoading] = useState(false)
  const [collabSaving, setCollabSaving] = useState(false)
  const [collabSubmitting, setCollabSubmitting] = useState(false)
  const [collabError, setCollabError] = useState('')

  // State khusus companyProjects yang terintegrasi backend
  const [projectEntries, setProjectEntries] = useState([])
  const [projectLoading, setProjectLoading] = useState(false)
  const [projectSaving, setProjectSaving] = useState(false)
  const [projectSubmitting, setProjectSubmitting] = useState(false)
  const [projectError, setProjectError] = useState('')

  // State khusus companyInvestments yang terintegrasi backend
  const [investmentEntries, setInvestmentEntries] = useState([])
  const [investmentLoading, setInvestmentLoading] = useState(false)
  const [investmentSaving, setInvestmentSaving] = useState(false)
  const [investmentSubmitting, setInvestmentSubmitting] = useState(false)
  const [investmentError, setInvestmentError] = useState('')

  // State khusus companyJobs yang terintegrasi backend
  const [jobVacancyEntries, setJobVacancyEntries] = useState([])
  const [jobVacancyLoading, setJobVacancyLoading] = useState(false)
  const [jobVacancySaving, setJobVacancySaving] = useState(false)
  const [jobVacancySubmitting, setJobVacancySubmitting] = useState(false)
  const [jobVacancyError, setJobVacancyError] = useState('')

  // State khusus companyInternships yang terintegrasi backend
  const [internshipEntries, setInternshipEntries] = useState([])
  const [internshipLoading, setInternshipLoading] = useState(false)
  const [internshipSaving, setInternshipSaving] = useState(false)
  const [internshipSubmitting, setInternshipSubmitting] = useState(false)
  const [internshipError, setInternshipError] = useState('')

  const isCollaboration = activeNav === 'companyCollaborations'
  const isProject = activeNav === 'companyProjects'
  const isInvestment = activeNav === 'companyInvestments'
  const isJobVacancy = activeNav === 'companyJobs'
  const isInternship = activeNav === 'companyInternships'
  const isProfileDependent = isProject || isInvestment || isJobVacancy || isInternship

  const loadCompanyProfile = useCallback(async () => {
    setProfileLoading(true)
    setProfileError('')
    try {
      const data = await getMyCompanyApi()
      setCompanyProfile(data || null)
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Gagal memuat profil perusahaan.'
      setProfileError(msg)
    } finally {
      setProfileLoading(false)
    }
  }, [])

  const loadCollaborations = useCallback(async () => {
    setCollabLoading(true)
    setCollabError('')
    try {
      const records = await getCompanyCollaborationsApi()
      const formatted = records.map((record) => ({
        id: record.id,
        status: record.status || 'draft',
        draft: fromCollaborationRecord(record),
      }))
      setCollabEntries(formatted)
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Gagal memuat draf kolaborasi.'
      setCollabError(msg)
      notify(msg, 'error')
    } finally {
      setCollabLoading(false)
    }
  }, [notify])

  const loadProjects = useCallback(async () => {
    setProjectLoading(true)
    setProjectError('')
    try {
      const records = await getCompanyProjectsApi()
      const formatted = records.map((record) => ({
        id: record.id,
        status: record.status || 'draft',
        draft: fromProjectRecord(record),
      }))
      setProjectEntries(formatted)
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Gagal memuat draf proyek.'
      setProjectError(msg)
      notify(msg, 'error')
    } finally {
      setProjectLoading(false)
    }
  }, [notify])

  const loadInvestments = useCallback(async () => {
    setInvestmentLoading(true)
    setInvestmentError('')
    try {
      const records = await getCompanyInvestmentsApi()
      const formatted = records.map((record) => ({
        id: record.id,
        status: record.status || 'draft',
        draft: fromInvestmentRecord(record),
      }))
      setInvestmentEntries(formatted)
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Gagal memuat draf investasi.'
      setInvestmentError(msg)
      notify(msg, 'error')
    } finally {
      setInvestmentLoading(false)
    }
  }, [notify])

  const loadJobVacancies = useCallback(async () => {
    setJobVacancyLoading(true)
    setJobVacancyError('')
    try {
      const records = await getCompanyJobVacanciesApi()
      const formatted = records.map((record) => ({
        id: record.id,
        status: record.status || 'draft',
        draft: fromJobVacancyRecord(record),
      }))
      setJobVacancyEntries(formatted)
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Gagal memuat draf lowongan kerja.'
      setJobVacancyError(msg)
      notify(msg, 'error')
    } finally {
      setJobVacancyLoading(false)
    }
  }, [notify])

  const loadInternships = useCallback(async () => {
    setInternshipLoading(true)
    setInternshipError('')
    try {
      const records = await getCompanyInternshipsApi()
      const formatted = records.map((record) => ({
        id: record.id,
        status: record.status || 'draft',
        draft: fromInternshipRecord(record),
      }))
      setInternshipEntries(formatted)
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Gagal memuat draf magang.'
      setInternshipError(msg)
      notify(msg, 'error')
    } finally {
      setInternshipLoading(false)
    }
  }, [notify])

  useEffect(() => {
    if (COMPANY_ROLES.includes(currentRole)) {
      if (isCollaboration) {
        loadCollaborations()
      } else if (isProject) {
        loadCompanyProfile()
        loadProjects()
      } else if (isInvestment) {
        loadCompanyProfile()
        loadInvestments()
      } else if (isJobVacancy) {
        loadCompanyProfile()
        loadJobVacancies()
      } else if (isInternship) {
        loadCompanyProfile()
        loadInternships()
      }
    }
  }, [isCollaboration, isProject, isInvestment, isJobVacancy, isInternship, currentRole, loadCollaborations, loadProjects, loadInvestments, loadJobVacancies, loadInternships, loadCompanyProfile])

  if (!COMPANY_ROLES.includes(currentRole))
    return (
      <p className="rounded-2xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 text-sm text-gray-600 dark:text-slate-300">
        Menu perusahaan tidak tersedia untuk akun ini.
      </p>
    )
  if (!menu)
    return (
      <p className="text-sm text-gray-600 dark:text-slate-300">
        Pilih jenis peluang perusahaan melalui sidebar.
      </p>
    )

  const view = views[menu.key] || emptyState()
  const list = isCollaboration
    ? collabEntries
    : isProject
      ? projectEntries
      : isInvestment
        ? investmentEntries
        : isJobVacancy
          ? jobVacancyEntries
          : isInternship
            ? internshipEntries
            : (localEntries[menu.key] || [])
  const editingEntry =
    view.editingId && list.find((entry) => String(entry.id) === String(view.editingId))

  const updateView = (patch) =>
    setViews((current) => ({
      ...current,
      [menu.key]: { ...(current[menu.key] || emptyState()), ...patch },
    }))

  const openForm = (editingId = null) =>
    updateView({ status: 'form', editingId, notice: '' })

  const backToList = (notice = '') =>
    updateView({ status: 'list', editingId: null, notice })

  const saveEntry = async (draft) => {
    if (isCollaboration) {
      setCollabSaving(true)
      try {
        if (view.editingId) {
          await updateCompanyCollaborationApi(view.editingId, draft)
          notify(`${menu.label} berhasil diperbarui.`, 'success')
        } else {
          await createCompanyCollaborationApi(draft)
          notify(`${menu.label} berhasil ditambahkan.`, 'success')
        }
        await loadCollaborations()
        backToList()
      } catch (err) {
        const msg = err.response?.data?.message || err.message || 'Gagal menyimpan draf kolaborasi.'
        notify(msg, 'error')
      } finally {
        setCollabSaving(false)
      }
      return
    }

    if (isProject) {
      setProjectSaving(true)
      try {
        if (view.editingId) {
          await updateCompanyProjectApi(view.editingId, draft)
          notify(`${menu.label} berhasil diperbarui.`, 'success')
        } else {
          await createCompanyProjectApi(draft)
          notify(`${menu.label} berhasil ditambahkan.`, 'success')
        }
        await loadProjects()
        backToList()
      } catch (err) {
        const msg = err.response?.data?.message || err.message || 'Gagal menyimpan draf proyek.'
        notify(msg, 'error')
      } finally {
        setProjectSaving(false)
      }
      return
    }

    if (isInvestment) {
      setInvestmentSaving(true)
      try {
        if (view.editingId) {
          await updateCompanyInvestmentApi(view.editingId, draft)
          notify(`${menu.label} berhasil diperbarui.`, 'success')
        } else {
          await createCompanyInvestmentApi(draft)
          notify(`${menu.label} berhasil ditambahkan.`, 'success')
        }
        await loadInvestments()
        backToList()
      } catch (err) {
        const msg = err.response?.data?.message || err.message || 'Gagal menyimpan draf investasi.'
        notify(msg, 'error')
      } finally {
        setInvestmentSaving(false)
      }
      return
    }

    if (isJobVacancy) {
      setJobVacancySaving(true)
      try {
        if (view.editingId) {
          await updateCompanyJobVacancyApi(view.editingId, draft)
          notify(`${menu.label} berhasil diperbarui.`, 'success')
        } else {
          await createCompanyJobVacancyApi(draft)
          notify(`${menu.label} berhasil ditambahkan.`, 'success')
        }
        await loadJobVacancies()
        backToList()
      } catch (err) {
        const msg = err.response?.data?.message || err.message || 'Gagal menyimpan draf lowongan kerja.'
        notify(msg, 'error')
      } finally {
        setJobVacancySaving(false)
      }
      return
    }

    if (isInternship) {
      setInternshipSaving(true)
      try {
        if (view.editingId) {
          await updateCompanyInternshipApi(view.editingId, draft)
          notify(`${menu.label} berhasil diperbarui.`, 'success')
        } else {
          await createCompanyInternshipApi(draft)
          notify(`${menu.label} berhasil ditambahkan.`, 'success')
        }
        await loadInternships()
        backToList()
      } catch (err) {
        const msg = err.response?.data?.message || err.message || 'Gagal menyimpan draf magang.'
        notify(msg, 'error')
      } finally {
        setInternshipSaving(false)
      }
      return
    }

    // Fallback simpan lokal untuk menu selain kolaborasi dan proyek
    setLocalEntries((current) => {
      const currentList = current[menu.key] || []
      const nextList = view.editingId
        ? currentList.map((entry) =>
            entry.id === view.editingId ? { ...entry, draft } : entry,
          )
        : [...currentList, { id: `${menu.key}-${Date.now()}`, draft }]
      return { ...current, [menu.key]: nextList }
    })
    backToList(
      view.editingId
        ? `${menu.label} berhasil diperbarui.`
        : `${menu.label} berhasil ditambahkan.`,
    )
  }

  const deleteEntry = async (id) => {
    if (isCollaboration) {
      try {
        await deleteCompanyCollaborationApi(id)
        notify(`${menu.label} berhasil dihapus.`, 'success')
        await loadCollaborations()
      } catch (err) {
        const msg = err.response?.data?.message || err.message || 'Gagal menghapus draf kolaborasi.'
        notify(msg, 'error')
      }
      return
    }

    if (isProject) {
      try {
        await deleteCompanyProjectApi(id)
        notify(`${menu.label} berhasil dihapus.`, 'success')
        await loadProjects()
      } catch (err) {
        const msg = err.response?.data?.message || err.message || 'Gagal menghapus draf proyek.'
        notify(msg, 'error')
      }
      return
    }

    if (isInvestment) {
      try {
        await deleteCompanyInvestmentApi(id)
        notify(`${menu.label} berhasil dihapus.`, 'success')
        await loadInvestments()
      } catch (err) {
        const msg = err.response?.data?.message || err.message || 'Gagal menghapus draf investasi.'
        notify(msg, 'error')
      }
      return
    }

    if (isJobVacancy) {
      try {
        await deleteCompanyJobVacancyApi(id)
        notify(`${menu.label} berhasil dihapus.`, 'success')
        await loadJobVacancies()
      } catch (err) {
        const msg = err.response?.data?.message || err.message || 'Gagal menghapus draf lowongan kerja.'
        notify(msg, 'error')
      }
      return
    }

    if (isInternship) {
      try {
        await deleteCompanyInternshipApi(id)
        notify(`${menu.label} berhasil dihapus.`, 'success')
        await loadInternships()
      } catch (err) {
        const msg = err.response?.data?.message || err.message || 'Gagal menghapus draf magang.'
        notify(msg, 'error')
      }
      return
    }

    // Fallback hapus lokal untuk menu selain kolaborasi dan proyek
    setLocalEntries((current) => ({
      ...current,
      [menu.key]: (current[menu.key] || []).filter((entry) => entry.id !== id),
    }))
    updateView({
      status: 'list',
      editingId: null,
      notice: `${menu.label} berhasil dihapus.`,
    })
  }

  const submitEntry = async (idOrDraft) => {
    if (isCollaboration) {
      setCollabSubmitting(true)
      try {
        let targetId = typeof idOrDraft === 'object' ? view.editingId : idOrDraft
        // Jika submit dipicu dari dalam form draf yang sedang diedit, simpan pembaruan draf terlebih dahulu
        if (typeof idOrDraft === 'object' && view.editingId) {
          await updateCompanyCollaborationApi(view.editingId, idOrDraft)
        }
        await submitCompanyCollaborationApi(targetId)
        notify('Pengajuan kolaborasi berhasil dikirim ke Admin untuk diperiksa.', 'success')
        await loadCollaborations()
        if (view.status === 'form') {
          backToList()
        }
      } catch (err) {
        const msg = err.response?.data?.message || err.message || 'Gagal mengirim pengajuan kolaborasi.'
        notify(msg, 'error')
      } finally {
        setCollabSubmitting(false)
      }
      return
    }

    if (isProject) {
      setProjectSubmitting(true)
      try {
        let targetId = typeof idOrDraft === 'object' ? view.editingId : idOrDraft
        // Jika submit dipicu dari dalam form draf yang sedang diedit, simpan pembaruan draf terlebih dahulu
        if (typeof idOrDraft === 'object' && view.editingId) {
          await updateCompanyProjectApi(view.editingId, idOrDraft)
        }
        await submitCompanyProjectApi(targetId)
        notify('Pengajuan proyek berhasil dikirim ke Admin untuk diperiksa.', 'success')
        await loadProjects()
        if (view.status === 'form') {
          backToList()
        }
      } catch (err) {
        const msg = err.response?.data?.message || err.message || 'Gagal mengirim pengajuan proyek.'
        notify(msg, 'error')
      } finally {
        setProjectSubmitting(false)
      }
      return
    }

    if (isInvestment) {
      setInvestmentSubmitting(true)
      try {
        let targetId = typeof idOrDraft === 'object' ? view.editingId : idOrDraft
        if (typeof idOrDraft === 'object' && view.editingId) {
          await updateCompanyInvestmentApi(view.editingId, idOrDraft)
        }
        await submitCompanyInvestmentApi(targetId)
        notify('Pengajuan investasi berhasil dikirim ke Admin untuk diperiksa.', 'success')
        await loadInvestments()
        if (view.status === 'form') backToList()
      } catch (err) {
        const msg = err.response?.data?.message || err.message || 'Gagal mengirim pengajuan investasi.'
        notify(msg, 'error')
      } finally {
        setInvestmentSubmitting(false)
      }
      return
    }

    if (isJobVacancy) {
      setJobVacancySubmitting(true)
      try {
        let targetId = typeof idOrDraft === 'object' ? view.editingId : idOrDraft
        if (typeof idOrDraft === 'object' && view.editingId) {
          await updateCompanyJobVacancyApi(view.editingId, idOrDraft)
        }
        await submitCompanyJobVacancyApi(targetId)
        notify('Pengajuan lowongan kerja berhasil dikirim ke Admin untuk diperiksa.', 'success')
        await loadJobVacancies()
        if (view.status === 'form') backToList()
      } catch (err) {
        const msg = err.response?.data?.message || err.message || 'Gagal mengirim pengajuan lowongan kerja.'
        notify(msg, 'error')
      } finally {
        setJobVacancySubmitting(false)
      }
      return
    }

    if (isInternship) {
      setInternshipSubmitting(true)
      try {
        let targetId = typeof idOrDraft === 'object' ? view.editingId : idOrDraft
        if (typeof idOrDraft === 'object' && view.editingId) {
          await updateCompanyInternshipApi(view.editingId, idOrDraft)
        }
        await submitCompanyInternshipApi(targetId)
        notify('Pengajuan kesempatan magang berhasil dikirim ke Admin untuk diperiksa.', 'success')
        await loadInternships()
        if (view.status === 'form') backToList()
      } catch (err) {
        const msg = err.response?.data?.message || err.message || 'Gagal mengirim pengajuan kesempatan magang.'
        notify(msg, 'error')
      } finally {
        setInternshipSubmitting(false)
      }
      return
    }
  }

  const isLoading = isCollaboration
    ? collabLoading
    : isProject
      ? (projectLoading || profileLoading)
      : isInvestment
        ? (investmentLoading || profileLoading)
        : isJobVacancy
          ? (jobVacancyLoading || profileLoading)
          : isInternship
            ? (internshipLoading || profileLoading)
            : false
  const isSaving = isCollaboration
    ? collabSaving
    : isProject
      ? projectSaving
      : isInvestment
        ? investmentSaving
        : isJobVacancy
          ? jobVacancySaving
          : isInternship
            ? internshipSaving
            : false
  const isSubmitting = isCollaboration
    ? collabSubmitting
    : isProject
      ? projectSubmitting
      : isInvestment
        ? investmentSubmitting
        : isJobVacancy
          ? jobVacancySubmitting
          : isInternship
            ? internshipSubmitting
            : false
  const errorMsg = isCollaboration
    ? collabError
    : isProject
      ? (projectError || profileError)
      : isInvestment
        ? (investmentError || profileError)
        : isJobVacancy
          ? (jobVacancyError || profileError)
          : isInternship
            ? (internshipError || profileError)
            : ''

  // Validasi kelengkapan Company Profile untuk modul Proyek
  const isProfileComplete = Boolean(
    companyProfile &&
    companyProfile.company_name?.trim() &&
    companyProfile.address?.trim() &&
    companyProfile.email?.trim()
  )

  const missingProfileFields = []
  if (!companyProfile?.company_name?.trim()) missingProfileFields.push('Nama Perusahaan')
  if (!companyProfile?.address?.trim()) missingProfileFields.push('Alamat Perusahaan')
  if (!companyProfile?.email?.trim()) missingProfileFields.push('Email Narahubung')

  const handleOpenProjectForm = (editingId = null) => {
    if (isProfileDependent && (!isProfileComplete || profileLoading || profileError)) {
      notify(
        'Lengkapi Company Profile (Nama Perusahaan, Alamat, dan Email) sebelum membuat atau mengedit pengajuan.',
        'error'
      )
      return
    }
    openForm(editingId)
  }

  const renderProfileIncompleteBanner = () => {
    if (!isProfileDependent) return null

    if (profileLoading) {
      return (
        <div className="flex items-center gap-3 rounded-2xl border border-sky-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
          <RefreshCw className="size-5 animate-spin text-sky-600 dark:text-sky-400" />
          <p className="text-sm text-gray-600 dark:text-slate-300">Memeriksa kelengkapan Company Profile...</p>
        </div>
      )
    }

    if (profileError) {
      return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/40 p-5 text-sm text-red-800 dark:text-red-300 shadow-sm">
          <div className="flex items-start gap-3">
            <AlertCircle className="size-5 shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
            <div>
              <p className="font-bold text-red-900 dark:text-red-200">Gagal Memeriksa Company Profile</p>
              <p className="mt-1 text-xs text-red-700 dark:text-red-300/90">{profileError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadCompanyProfile}
            className="inline-flex items-center justify-center gap-1.5 self-start sm:self-center rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 transition"
          >
            <RefreshCw size={14} />
            Coba Lagi
          </button>
        </div>
      )
    }

    if (!isProfileComplete) {
      return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/40 p-5 text-sm text-amber-800 dark:text-amber-300 shadow-sm">
          <div className="flex items-start gap-3">
            <AlertCircle className="size-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div>
              <p className="font-bold text-amber-900 dark:text-amber-200">Profil Perusahaan Belum Lengkap</p>
              <p className="mt-1 text-xs text-amber-700 dark:text-amber-300/90 leading-relaxed">
                Untuk mengajukan atau mengelola pengajuan ini, data identitas perusahaan berikut wajib dilengkapi terlebih dahulu di halaman profil:
                <span className="font-semibold text-amber-900 dark:text-amber-200 ml-1">
                  {missingProfileFields.join(', ')}
                </span>.
              </p>
            </div>
          </div>
          {onNavigateProfile && (
            <button
              type="button"
              onClick={onNavigateProfile}
              className="inline-flex items-center justify-center gap-1.5 self-start sm:self-center shrink-0 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-amber-700 transition shadow-sm cursor-pointer"
            >
              <Building2 size={14} />
              Lengkapi Profile
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      )
    }

    return null
  }

  // Jika form dibuka tetapi profil belum lengkap pada modul yang bergantung pada profil, tampilkan peringatan dan cegah form
  const showProjectBlocked = isProfileDependent && (!isProfileComplete || profileLoading || profileError)

  return (
    <div className="space-y-5">
      {feedback}
      {renderProfileIncompleteBanner()}
      {view.status === 'form' ? (
        showProjectBlocked ? (
          <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-white dark:bg-slate-900 p-8 text-center space-y-4 shadow-sm">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Building2 size={28} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Company Profile Belum Lengkap</h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-slate-400 max-w-md mx-auto">
                Formulir ini menggunakan identitas resmi perusahaan (Nama, Alamat, dan Email) langsung dari profil perusahaan Anda. Lengkapi profil terlebih dahulu sebelum membuat pengajuan.
              </p>
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => backToList()}
                className="rounded-xl border border-gray-200 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800"
              >
                Kembali ke Daftar
              </button>
              {onNavigateProfile && (
                <button
                  type="button"
                  onClick={onNavigateProfile}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-amber-700"
                >
                  Buka Halaman Profile
                  <ArrowRight size={14} />
                </button>
              )}
            </div>
          </div>
        ) : (
          <CompanyForm
            key={view.editingId ?? 'new'}
            menu={menu}
            editing={Boolean(view.editingId)}
            status={editingEntry?.status || 'draft'}
            saving={isSaving}
            submitting={isSubmitting}
            initialDraft={
              editingEntry?.draft
                ? {
                    ...editingEntry.draft,
                    ...(isProfileDependent && companyProfile
                      ? {
                          company: companyProfile.company_name || editingEntry.draft.company,
                          location: companyProfile.address || editingEntry.draft.location,
                          contact_email: companyProfile.email || editingEntry.draft.contact_email,
                        }
                      : {}),
                  }
                : {
                    ...emptyCompanyDraft(menu),
                    ...(isProfileDependent && companyProfile
                      ? {
                          company: companyProfile.company_name || '',
                          location: companyProfile.address || '',
                          contact_email: companyProfile.email || '',
                        }
                      : {}),
                  }
            }
            companyProfile={isProfileDependent ? companyProfile : null}
            onSave={saveEntry}
            onSubmit={submitEntry}
            onCancel={() => backToList()}
          />
        )
      ) : (
        <CompanyOpportunityList
          menu={menu}
          entries={list}
          notice={view.notice}
          loading={isLoading}
          error={errorMsg}
          onAdd={() => handleOpenProjectForm()}
          onEdit={(id) => handleOpenProjectForm(id)}
          onDelete={deleteEntry}
          onSubmit={submitEntry}
          submitting={isSubmitting}
          initialDetailId={initialDetailId}
        />
      )}
    </div>
  )
}


