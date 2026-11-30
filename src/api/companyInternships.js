import api from './axios'

export const toInternshipPayload = (draft) => ({
  title: String(draft.title || '').trim(),
  company: String(draft.company || '').trim(),
  location: String(draft.location || '').trim(),
  contact_email: String(draft.contact_email || '').trim(),
  department: String(draft.department || '').trim(),
  work_mode: String(draft.work_mode || '').trim(),
  education: String(draft.education || '').trim(),
  quota:
    draft.quota !== '' && draft.quota !== undefined && draft.quota !== null
      ? Number(draft.quota)
      : 1,
  duration:
    draft.duration !== '' && draft.duration !== undefined && draft.duration !== null
      ? Number(draft.duration)
      : 1,
  allowance:
    draft.allowance !== '' && draft.allowance !== undefined && draft.allowance !== null
      ? Number(draft.allowance)
      : null,
  start_date: String(draft.start_date || '').trim(),
  deadline: String(draft.deadline || '').trim(),
  description: String(draft.description || '').trim(),
  requirements: String(draft.requirements || '').trim(),
})

export const fromInternshipRecord = (record) => ({
  title: record.title || '',
  company: record.company || '',
  location: record.location || '',
  contact_email: record.contact_email || '',
  department: record.department || '',
  work_mode: record.work_mode || '',
  education: record.education || '',
  quota: record.quota != null ? String(record.quota) : '',
  duration: record.duration != null ? String(record.duration) : '',
  allowance: record.allowance != null ? String(record.allowance) : '',
  start_date: record.start_date || '',
  deadline: record.deadline || '',
  description: record.description || '',
  requirements: record.requirements || '',
})

export const getCompanyInternshipsApi = async () => {
  const res = await api.get('/company/internships')
  return res.data?.data || []
}

export const getCompanyInternshipByIdApi = async (id) => {
  const res = await api.get(`/company/internships/${id}`)
  return res.data?.data || res.data
}

export const createCompanyInternshipApi = async (draft) => {
  const res = await api.post('/company/internships', toInternshipPayload(draft))
  return res.data?.data || res.data
}

export const updateCompanyInternshipApi = async (id, draft) => {
  const res = await api.put(`/company/internships/${id}`, toInternshipPayload(draft))
  return res.data?.data || res.data
}

export const deleteCompanyInternshipApi = async (id) => {
  const res = await api.delete(`/company/internships/${id}`)
  return res.data
}

export const submitCompanyInternshipApi = async (id) => {
  const res = await api.patch(`/company/internships/${id}/submit`)
  return res.data?.data || res.data
}
