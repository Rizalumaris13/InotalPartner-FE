import api from './axios'

export const toJobVacancyPayload = (draft) => ({
  title: String(draft.title || '').trim(),
  company: String(draft.company || '').trim(),
  location: String(draft.location || '').trim(),
  contact_email: String(draft.contact_email || '').trim(),
  employment: String(draft.employment || '').trim(),
  work_mode: String(draft.work_mode || '').trim(),
  education: String(draft.education || '').trim(),
  experience: String(draft.experience || '').trim(),
  salary_min:
    draft.salary_min !== '' && draft.salary_min !== undefined && draft.salary_min !== null
      ? Number(draft.salary_min)
      : null,
  salary_max:
    draft.salary_max !== '' && draft.salary_max !== undefined && draft.salary_max !== null
      ? Number(draft.salary_max)
      : null,
  quota:
    draft.quota !== '' && draft.quota !== undefined && draft.quota !== null
      ? Number(draft.quota)
      : 1,
  deadline: String(draft.deadline || '').trim(),
  description: String(draft.description || '').trim(),
  requirements: String(draft.requirements || '').trim(),
})

export const fromJobVacancyRecord = (record) => ({
  title: record.title || '',
  company: record.company || '',
  location: record.location || '',
  contact_email: record.contact_email || '',
  employment: record.employment || '',
  work_mode: record.work_mode || '',
  education: record.education || '',
  experience: record.experience || '',
  salary_min: record.salary_min != null ? String(record.salary_min) : '',
  salary_max: record.salary_max != null ? String(record.salary_max) : '',
  quota: record.quota != null ? String(record.quota) : '',
  deadline: record.deadline || '',
  description: record.description || '',
  requirements: record.requirements || '',
})

export const getCompanyJobVacanciesApi = async () => {
  const res = await api.get('/company/jobs')
  return res.data?.data || []
}

export const getCompanyJobVacancyByIdApi = async (id) => {
  const res = await api.get(`/company/jobs/${id}`)
  return res.data?.data || res.data
}

export const createCompanyJobVacancyApi = async (draft) => {
  const res = await api.post('/company/jobs', toJobVacancyPayload(draft))
  return res.data?.data || res.data
}

export const updateCompanyJobVacancyApi = async (id, draft) => {
  const res = await api.put(`/company/jobs/${id}`, toJobVacancyPayload(draft))
  return res.data?.data || res.data
}

export const deleteCompanyJobVacancyApi = async (id) => {
  const res = await api.delete(`/company/jobs/${id}`)
  return res.data
}

export const submitCompanyJobVacancyApi = async (id) => {
  const res = await api.patch(`/company/jobs/${id}/submit`)
  return res.data?.data || res.data
}
