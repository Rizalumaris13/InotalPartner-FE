import { useState, useEffect, useCallback } from 'react'
import CompanyForm from '../components/CompanyForm'
import CompanyOpportunityList from '../components/CompanyOpportunityList'
import { COMPANY_MENUS, COMPANY_ROLES } from '../data/companyInputs'
import { emptyCompanyDraft } from '../utils/companyInputs'
import { useFeedback } from '../hooks/useFeedback'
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

const emptyState = () => ({ status: 'list', editingId: null, notice: '' })

export default function CompanyInputPage({ activeNav, role }) {
  const currentRole = typeof role === 'object' ? role?.name : role
  const menu = COMPANY_MENUS.find((item) => item.key === activeNav)
  const { notify, feedback } = useFeedback()

  // Local state untuk menu non-API (magang, investasi, lowongan)
  const [localEntries, setLocalEntries] = useState({})
  const [views, setViews] = useState({})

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

  const isCollaboration = activeNav === 'companyCollaborations'
  const isProject = activeNav === 'companyProjects'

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

  useEffect(() => {
    if (COMPANY_ROLES.includes(currentRole)) {
      if (isCollaboration) {
        loadCollaborations()
      } else if (isProject) {
        loadProjects()
      }
    }
  }, [isCollaboration, isProject, currentRole, loadCollaborations, loadProjects])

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
  }

  const isLoading = isCollaboration ? collabLoading : isProject ? projectLoading : false
  const isSaving = isCollaboration ? collabSaving : isProject ? projectSaving : false
  const isSubmitting = isCollaboration ? collabSubmitting : isProject ? projectSubmitting : false
  const errorMsg = isCollaboration ? collabError : isProject ? projectError : ''

  return (
    <>
      {feedback}
      {view.status === 'form' ? (
        <CompanyForm
          key={view.editingId ?? 'new'}
          menu={menu}
          editing={Boolean(view.editingId)}
          status={editingEntry?.status || 'draft'}
          saving={isSaving}
          submitting={isSubmitting}
          initialDraft={
            editingEntry?.draft
              ? { ...editingEntry.draft }
              : emptyCompanyDraft(menu)
          }
          onSave={saveEntry}
          onSubmit={submitEntry}
          onCancel={() => backToList()}
        />
      ) : (
        <CompanyOpportunityList
          menu={menu}
          entries={list}
          notice={view.notice}
          loading={isLoading}
          error={errorMsg}
          onAdd={() => openForm()}
          onEdit={openForm}
          onDelete={deleteEntry}
          onSubmit={submitEntry}
        />
      )}
    </>
  )
}


