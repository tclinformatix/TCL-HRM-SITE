import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/utils/httpClient', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    erpHttp: {
      baseUrl: 'http://erp.test',
      get: vi.fn(),
      post: vi.fn(),
      patch: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
      blob: vi.fn(),
    },
  }
})

import { erpHttp } from '@/utils/httpClient'
import { projectsApi, PLANNING_PROJECTS_BASE_PATH } from '../utils/projectsApi'
import { planningProfileApi } from '../[code]/_features/overview/utils/planningProfileApi'
import { PLANNING_PROJECTS_CONFIG } from '../config/module.config'

describe('Phase 2.7 — Planning Projects Explorer (Arch A)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('declares Arch A module config with project_code rowKey and company_id scoping', () => {
    expect(PLANNING_PROJECTS_CONFIG.featureName).toBe('planning-program')
    expect(PLANNING_PROJECTS_CONFIG.rowKey).toBe('project_code')
    expect(PLANNING_PROJECTS_CONFIG.companyParamKey).toBe('company_id')
    expect(PLANNING_PROJECTS_CONFIG.basePath).toBe('/planning-forecasting/projects')
    expect(PLANNING_PROJECTS_BASE_PATH).toBe('/api/project-management/planning/projects')
  })

  it('routes projectsApi list, company utils, and project-scoped utils through erpHttp', async () => {
    erpHttp.get.mockResolvedValue({ results: [], count: 0 })

    await projectsApi.get({ company_id: 'comp-1', page: 2, page_size: 20, search: 'PRJ' })
    expect(erpHttp.get).toHaveBeenCalledWith(
      '/api/project-management/planning/projects/fetch-projects/',
      { params: { company_id: 'comp-1', page: 2, page_size: 20, search: 'PRJ' } }
    )

    await projectsApi.getUtils({ static: 'true' })
    expect(erpHttp.get).toHaveBeenCalledWith('/api/project-management/planning/utility/utils/', {
      params: { static: 'true' },
    })

    await projectsApi.getProjectUtils('PRJ-001')
    expect(erpHttp.get).toHaveBeenCalledWith('/api/project-management/planning/projects/utils/', {
      params: { project: 'PRJ-001' },
    })
  })

  it('routes planningProfileApi calls through erpHttp', async () => {
    erpHttp.get.mockResolvedValue({})
    erpHttp.post.mockResolvedValue({})

    await planningProfileApi.getProfile('PRJ-001')
    expect(erpHttp.get).toHaveBeenCalledWith(
      '/api/project-management/planning/projects/PRJ-001/get-planning-profile/'
    )

    await planningProfileApi.setProfile('PRJ-001', { priority: 'high' })
    expect(erpHttp.post).toHaveBeenCalledWith(
      '/api/project-management/planning/projects/PRJ-001/set-planning-profile/',
      { priority: 'high' }
    )

    await planningProfileApi.alignGoal('PRJ-001', { strategic_goal: 3 })
    expect(erpHttp.post).toHaveBeenCalledWith(
      '/api/project-management/planning/projects/PRJ-001/align-goal/',
      { strategic_goal: 3 }
    )

    await planningProfileApi.unalignGoal('PRJ-001', 3)
    expect(erpHttp.post).toHaveBeenCalledWith(
      '/api/project-management/planning/projects/PRJ-001/unalign-goal/3/',
      {}
    )
  })
})
