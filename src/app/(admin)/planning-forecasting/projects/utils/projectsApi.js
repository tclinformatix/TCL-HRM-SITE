import { PLANNING_BASE, getHeaders, handleApiError } from '../../_shared/planningApi'

const PROJECTS = `${PLANNING_BASE}/projects`
const GET = (url) => fetch(url, { headers: getHeaders() }).then(handleApiError)

export const projectsApi = {
  getUtils: (projectCode) => {
    const p = new URLSearchParams()
    if (projectCode) p.set('project_code', projectCode)
    return GET(`${PROJECTS}/utils/?${p.toString()}`)
  },
  list: (companyId, { page, page_size, search } = {}) => {
    const p = new URLSearchParams()
    if (companyId) p.set('company_id', companyId)
    if (page) p.set('page', page)
    if (page_size) p.set('page_size', page_size)
    if (search) p.set('search', search)
    return GET(`${PROJECTS}/fetch-projects/?${p.toString()}`)
  },
}
