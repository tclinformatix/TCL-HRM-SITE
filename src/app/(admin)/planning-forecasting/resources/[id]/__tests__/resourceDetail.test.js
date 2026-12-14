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
import { todayDhaka, shiftDate } from '@/core'
import {
  RESOURCE_BASE_PATH,
  resourceApi,
  teamApi,
  skillApi,
  assignmentApi,
  capacityApi,
  recommendationApi,
} from '../../utils/resourceApi'
import {
  RESOURCE_DETAIL_MODULE_CONFIG,
  RESOURCE_SKILLS_TAB,
  RESOURCE_RATES_TAB,
  RESOURCE_AVAILABILITY_TAB,
} from '../config/module.config'
import { RESOURCE_DETAIL_CONFIG } from '../config/detail.config'
import {
  resourceEditSchema,
  buildResourceEditFormConfig,
  resourceSkillSchema,
  buildResourceSkillFormConfig,
  resourceRateSchema,
  buildResourceRateFormConfig,
} from '../config/form.config'
import { normalizeAvailabilityRows } from '../components/AvailabilityTab'

describe('Phase 2.7 — Planning Resources Detail & resourceApi (Arch A)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('resourceApi & sibling resource-planning clients (erpHttp)', () => {
    it('routes resource detail, CRUD, skills, rates, availability, and utils through erpHttp', async () => {
      expect(RESOURCE_BASE_PATH).toBe('/api/project-management/resource-planning/resources')
      erpHttp.get.mockResolvedValue({ data: { id: 10, name: 'Crane A' } })
      erpHttp.post.mockResolvedValue({ id: 1 })
      erpHttp.patch.mockResolvedValue({ id: 10 })
      erpHttp.delete.mockResolvedValue(null)

      const rec = await resourceApi.getById(10)
      expect(rec).toEqual({ id: 10, name: 'Crane A' })
      expect(erpHttp.get).toHaveBeenCalledWith(
        '/api/project-management/resource-planning/resources/10/get-resource/'
      )

      await resourceApi.getUtils('comp-1')
      expect(erpHttp.get).toHaveBeenCalledWith(
        '/api/project-management/resource-planning/resources/utils/',
        { params: { company_id: 'comp-1' } }
      )

      await resourceApi.skillUtils({ company_id: 'comp-1' })
      expect(erpHttp.get).toHaveBeenCalledWith(
        '/api/project-management/resource-planning/resources/resource-skills/utils/',
        { params: { company_id: 'comp-1' } }
      )

      await resourceApi.rateUtils({ company_id: 'comp-1' })
      expect(erpHttp.get).toHaveBeenCalledWith(
        '/api/project-management/resource-planning/resources/resource-rates/utils/',
        { params: { company_id: 'comp-1' } }
      )

      await resourceApi.availability(10, '2026-12-01', '2026-12-14')
      expect(erpHttp.get).toHaveBeenCalledWith(
        '/api/project-management/resource-planning/resources/10/availability/',
        { params: { from: '2026-12-01', to: '2026-12-14' } }
      )

      await resourceApi.refreshAvailability(10)
      expect(erpHttp.post).toHaveBeenCalledWith(
        '/api/project-management/resource-planning/resources/10/refresh-availability/',
        {}
      )

      await resourceApi.addSkill(10, { skill: 5, proficiency: 'expert' })
      expect(erpHttp.post).toHaveBeenCalledWith(
        '/api/project-management/resource-planning/resources/10/add-skill/',
        { skill: 5, proficiency: 'expert' }
      )

      await resourceApi.updateRate(10, 77, { hourly_rate: 500 })
      expect(erpHttp.patch).toHaveBeenCalledWith(
        '/api/project-management/resource-planning/resources/10/update-rate/77/',
        { hourly_rate: 500 }
      )
    })

    it('preserves teamApi, skillApi, assignmentApi, capacityApi, and recommendationApi contracts', async () => {
      erpHttp.get.mockResolvedValue({})
      erpHttp.post.mockResolvedValue({})

      await teamApi.list('comp-1', { page: 1 })
      expect(erpHttp.get).toHaveBeenCalledWith(
        '/api/project-management/resource-planning/teams/fetch-teams/',
        { params: { company_id: 'comp-1', page: 1 } }
      )

      await skillApi.list('comp-1')
      expect(erpHttp.get).toHaveBeenCalledWith(
        '/api/project-management/resource-planning/skills/fetch-skills/',
        { params: { company_id: 'comp-1' } }
      )

      await assignmentApi.confirm(4)
      expect(erpHttp.post).toHaveBeenCalledWith(
        '/api/project-management/resource-planning/assignments/4/confirm/',
        {}
      )

      await capacityApi.utils('PRJ-100', 'project')
      expect(erpHttp.get).toHaveBeenCalledWith(
        '/api/project-management/resource-planning/capacity/utils/',
        { params: { project: 'PRJ-100', scope_type: 'project' } }
      )

      await capacityApi.utils('12345678-1234-1234-1234-1234567890ab')
      expect(erpHttp.get).toHaveBeenCalledWith(
        '/api/project-management/resource-planning/capacity/utils/',
        { params: { company_id: '12345678-1234-1234-1234-1234567890ab' } }
      )

      await recommendationApi.generate('comp-1', { horizon: 30 })
      expect(erpHttp.post).toHaveBeenCalledWith(
        '/api/project-management/resource-planning/recommendations/generate/',
        { horizon: 30 },
        { params: { company_id: 'comp-1' } }
      )
    })
  })

  describe('Module, Detail & 3 Tab Configs', () => {
    it('defines RESOURCE_DETAIL_MODULE_CONFIG and all 3 CrudTabTable configs', () => {
      expect(RESOURCE_DETAIL_MODULE_CONFIG.featureName).toBe('resource-planning')
      expect(RESOURCE_SKILLS_TAB.key).toBe('resource_skills')
      expect(RESOURCE_RATES_TAB.key).toBe('resource_rates')
      expect(RESOURCE_AVAILABILITY_TAB.key).toBe('resource_availability')
      expect(RESOURCE_AVAILABILITY_TAB.rowKey).toBe('date')

      const sample = {
        id: 10,
        name: 'Excavator 1',
        code: 'RES-001',
        resource_type: 'machine',
        status: 'active',
        capacity_per_day: 8.5,
        is_consumable: false,
        reference_source: 'internal',
      }
      expect(RESOURCE_DETAIL_CONFIG.title(sample)).toBe('Excavator 1')
      expect(RESOURCE_DETAIL_CONFIG.status(sample)).toBe('active')
      expect(RESOURCE_DETAIL_CONFIG.stats(sample)).toHaveLength(4)
      expect(RESOURCE_DETAIL_CONFIG.sections(sample)[0].fields).toHaveLength(15)
    })
  })

  describe('Forms & Normalization', () => {
    it('validates and transforms Resource Edit payload and resolves dynamic companyId', () => {
      expect(
        resourceEditSchema.safeParse({
          name: 'Excavator 1',
          resource_type: 'machine',
          status: 'active',
        }).success
      ).toBe(true)

      const cfg = buildResourceEditFormConfig({ companyId: 'fallback-comp' })
      const typeField = cfg.fields.find((f) => f.name === 'resource_type')
      expect(typeField.companyId({}, { record: { company: 'rec-comp' } })).toBe('rec-comp')
      expect(typeField.companyId({}, { record: null })).toBe('fallback-comp')

      const initial = cfg.initialValues({
        name: 'Excavator',
        code: 'EX-1',
        capacity_per_day: 8.1234,
        employee: { employee_id: 'EMP-9' },
        department_ref: { employee_department_id: 'DEP-2' },
      })
      expect(initial.employee).toBe('EMP-9')
      expect(initial.department_ref).toBe('DEP-2')
      expect(initial.capacity_per_day).toBe('8.124')

      const payload = cfg.transformSubmit({
        name: ' Excavator ',
        code: '',
        resource_type: 'machine',
        status: 'active',
        capacity_per_day: '8.1234',
        is_consumable: false,
        reference_source: 'internal',
        reference_id: '',
        employee: '',
        unit_of_measure: '',
        default_calendar: '',
        home_location_ref: '',
        department_ref: '',
      })
      expect(payload.name).toBe('Excavator')
      expect(payload.code).toBeUndefined()
      expect(payload.capacity_per_day).toBe(8.124)
      expect(payload.employee).toBeNull()
    })

    it('validates Skill certification date against todayDhaka() and transforms create/edit payloads', () => {
      const today = todayDhaka()
      const yesterday = shiftDate(today, -1)
      const tomorrow = shiftDate(today, 1)

      expect(
        resourceSkillSchema.safeParse({
          skill: '5',
          proficiency: 'expert',
          certified: true,
          certified_until: '',
        }).success
      ).toBe(false)

      expect(
        resourceSkillSchema.safeParse({
          skill: '5',
          proficiency: 'expert',
          certified: true,
          certified_until: yesterday,
        }).success
      ).toBe(false)

      expect(
        resourceSkillSchema.safeParse({
          skill: '5',
          proficiency: 'expert',
          certified: true,
          certified_until: tomorrow,
        }).success
      ).toBe(true)

      const cfg = buildResourceSkillFormConfig({ companyId: 'c-1' })
      expect(
        cfg.transformSubmit(
          { skill: '5', proficiency: 'expert', certified: true, certified_until: tomorrow },
          { isEdit: true }
        )
      ).toEqual({
        proficiency: 'expert',
        certified: true,
        certified_until: tomorrow,
        source: 'manual',
      })
      expect(
        cfg.transformSubmit(
          { skill: '5', proficiency: 'expert', certified: false, certified_until: '' },
          { isEdit: false }
        )
      ).toEqual({
        skill: '5',
        proficiency: 'expert',
        certified: false,
        certified_until: null,
        source: 'manual',
      })
    })

    it('validates Rate schema and formats initial/submit values', () => {
      expect(
        resourceRateSchema.safeParse({
          rate_type: 'standard',
          cost_basis: 'hourly',
          hourly_rate: '250.5',
          effective_from: '2026-12-01',
        }).success
      ).toBe(true)
      expect(resourceRateSchema.safeParse({ rate_type: 'standard' }).success).toBe(false)

      const cfg = buildResourceRateFormConfig({ companyId: 'c-1' })
      expect(
        cfg.initialValues({
          rate_type: 'overtime',
          hourly_rate: 100,
          effective_from: '2026-12-01T00:00:00Z',
        }).effective_from
      ).toBe('2026-12-01')

      expect(
        cfg.transformSubmit({
          rate_type: 'standard',
          cost_basis: 'hourly',
          hourly_rate: '120.1234',
          daily_rate: '',
          currency: '',
          effective_from: '2026-12-01',
          effective_to: '',
        })
      ).toEqual({
        rate_type: 'standard',
        cost_basis: 'hourly',
        hourly_rate: 120.124,
        daily_rate: null,
        currency: 'BDT',
        effective_from: '2026-12-01',
        effective_to: null,
        source: 'manual',
      })
    })

    it('normalizes all 4 backend availability response shapes', () => {
      expect(normalizeAvailabilityRows([{ date: '2026-12-01', hours: 8 }])).toEqual([
        { date: '2026-12-01', hours: 8 },
      ])
      expect(normalizeAvailabilityRows({ data: { days: [{ date: '2026-12-02', available_hours: 6 }] } })).toEqual([
        { date: '2026-12-02', available_hours: 6 },
      ])
      expect(normalizeAvailabilityRows({ availability: { '2026-12-03': [7.5, 'shift'] } })).toEqual([
        { date: '2026-12-03', hours: 7.5 },
      ])
      expect(normalizeAvailabilityRows({ '2026-12-04': 8, resource_id: 10 })).toEqual([
        { date: '2026-12-04', hours: 8 },
      ])
    })
  })
})
