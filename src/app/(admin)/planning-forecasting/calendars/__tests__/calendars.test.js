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
import {
  PM_PATH,
  PLANNING_PATH,
  unwrapPlanningRecord,
  toPlanningCompanyParams,
  planningCommonApi,
} from '../../_shared/planningApi'
import { calendarApi, CALENDAR_BASE_PATH } from '../utils/calendarApi'
import {
  WEEKDAYS,
  computeHours,
  buildDefaultWorkdays,
  groupDatesByMonth,
  parseImportHolidaysCsv,
} from '../utils/calendarUtils'
import {
  CALENDAR_CONFIG,
  CALENDAR_HOLIDAYS_TAB,
  CALENDAR_SHIFTS_TAB,
} from '../config/module.config'
import { CALENDAR_DETAIL_CONFIG } from '../config/detail.config'
import {
  calendarCreateSchema,
  calendarEditSchema,
  buildCalendarFormConfig,
  calendarHolidaySchema,
  CALENDAR_HOLIDAY_FORM_CONFIG,
  calendarShiftSchema,
  CALENDAR_SHIFT_FORM_CONFIG,
  importHolidaysSchema,
} from '../config/form.config'

describe('Phase 2.7 — Planning Shared API & Calendars Module (Arch A)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Shared planningApi helpers & erpHttp migration', () => {
    it('exports relative ERP paths and unwraps both flat and `{ data }` records', () => {
      expect(PM_PATH).toBe('/api/project-management')
      expect(PLANNING_PATH).toBe('/api/project-management/planning')
      expect(unwrapPlanningRecord({ data: { id: 7, name: 'Main' } })).toEqual({ id: 7, name: 'Main' })
      expect(unwrapPlanningRecord({ id: 7, name: 'Main' })).toEqual({ id: 7, name: 'Main' })
      expect(unwrapPlanningRecord({ data: [1, 2] })).toEqual({ data: [1, 2] })
    })

    it('normalizes primitive companyId and object params for planning utils', () => {
      expect(toPlanningCompanyParams('comp-1')).toEqual({ company_id: 'comp-1' })
      expect(toPlanningCompanyParams({ companyId: 'comp-2', static: 'true', empty: '' })).toEqual({
        company_id: 'comp-2',
        static: 'true',
      })
    })

    it('routes planningCommonApi through erpHttp', async () => {
      erpHttp.get.mockResolvedValue({ companies: [] })
      await planningCommonApi.getUtils({ static: 'true' })
      expect(erpHttp.get).toHaveBeenCalledWith('/api/project-management/planning/utility/utils/', {
        params: { static: 'true' },
      })

      await planningCommonApi.portfolioHealth('c-1')
      expect(erpHttp.get).toHaveBeenCalledWith(
        '/api/project-management/dashboard/cockpit/portfolio-health/',
        { params: { company_id: 'c-1' } }
      )

      await planningCommonApi.projectHealth('PRJ-01')
      expect(erpHttp.get).toHaveBeenCalledWith(
        '/api/project-management/dashboard/cockpit/PRJ-01/project-health/'
      )
    })
  })

  describe('calendarApi (erpHttp)', () => {
    it('hits exact calendar CRUD, workdays, holiday, shift, probe, and history endpoints', async () => {
      expect(CALENDAR_BASE_PATH).toBe('/api/project-management/planning/calendars')
      erpHttp.get.mockResolvedValue({ data: { id: 5, name: 'Site 6-day' } })
      erpHttp.post.mockResolvedValue({ id: 5 })
      erpHttp.patch.mockResolvedValue({ id: 5 })
      erpHttp.delete.mockResolvedValue(null)

      await calendarApi.get({ company_id: 'c-1', page: 1, page_size: 10, calendar_type: 'standard' })
      expect(erpHttp.get).toHaveBeenCalledWith(
        '/api/project-management/planning/calendars/fetch-calendars/',
        { params: { company_id: 'c-1', page: 1, page_size: 10, calendar_type: 'standard' } }
      )

      const rec = await calendarApi.getById(5)
      expect(rec).toEqual({ id: 5, name: 'Site 6-day' })
      expect(erpHttp.get).toHaveBeenCalledWith(
        '/api/project-management/planning/calendars/5/get-calendar/',
        { params: {} }
      )

      await calendarApi.create({ company: 'c-1', name: 'Site 6-day' })
      expect(erpHttp.post).toHaveBeenCalledWith(
        '/api/project-management/planning/calendars/create-calendar/',
        { company: 'c-1', name: 'Site 6-day' }
      )

      await calendarApi.update(5, { name: 'Updated' })
      expect(erpHttp.patch).toHaveBeenCalledWith(
        '/api/project-management/planning/calendars/5/update-calendar/',
        { name: 'Updated' }
      )

      await calendarApi.delete(5)
      expect(erpHttp.delete).toHaveBeenCalledWith(
        '/api/project-management/planning/calendars/5/delete-calendar/'
      )

      await calendarApi.setWorkdays(5, [{ weekday: 0, is_working: true }])
      expect(erpHttp.post).toHaveBeenCalledWith(
        '/api/project-management/planning/calendars/5/set-workdays/',
        { workdays: [{ weekday: 0, is_working: true }] }
      )

      await calendarApi.createHoliday(5, { date: '2026-12-16', name: 'Victory Day' })
      expect(erpHttp.post).toHaveBeenCalledWith(
        '/api/project-management/planning/calendars/5/create-holiday/',
        { date: '2026-12-16', name: 'Victory Day' }
      )

      await calendarApi.deleteHoliday(5, 99)
      expect(erpHttp.delete).toHaveBeenCalledWith(
        '/api/project-management/planning/calendars/5/delete-holiday/99/'
      )

      await calendarApi.importHolidays(5, null)
      expect(erpHttp.post).toHaveBeenCalledWith(
        '/api/project-management/planning/calendars/5/import-holidays/',
        {}
      )

      await calendarApi.createShift(5, { shift_name: 'Night', start_time: '20:00', end_time: '23:00', hours: 3 })
      expect(erpHttp.post).toHaveBeenCalledWith(
        '/api/project-management/planning/calendars/5/create-shift/',
        { shift_name: 'Night', start_time: '20:00', end_time: '23:00', hours: 3 }
      )

      await calendarApi.deleteShift(5, 12)
      expect(erpHttp.delete).toHaveBeenCalledWith(
        '/api/project-management/planning/calendars/5/delete-shift/12/'
      )

      await calendarApi.workingDays(5, '2026-12-01', '2026-12-31')
      expect(erpHttp.get).toHaveBeenCalledWith(
        '/api/project-management/planning/calendars/5/working-days/',
        { params: { from: '2026-12-01', to: '2026-12-31' } }
      )
    })
  })

  describe('calendarUtils', () => {
    it('computes net working hours, builds 7-day defaults, groups dates, and parses CSV holidays', () => {
      expect(WEEKDAYS).toHaveLength(7)
      expect(computeHours('09:00', '17:00', 60)).toBe(7)
      expect(computeHours('10:00', '09:00', 0)).toBe(0)
      expect(computeHours('', '17:00', 0)).toBe(0)

      const defaults = buildDefaultWorkdays({
        workdays: [{ weekday: 0, is_working: true, work_start: '08:00', work_end: '16:00', break_minutes: 30 }],
      })
      expect(defaults).toHaveLength(7)
      expect(defaults[0]).toEqual({
        weekday: 0,
        is_working: true,
        work_start: '08:00',
        work_end: '16:00',
        break_minutes: 30,
      })
      expect(defaults[5].is_working).toBe(false)

      expect(groupDatesByMonth(['2026-12-01', '2026-12-16', '2027-01-05'])).toEqual({
        2026: { December: [1, 16] },
        2027: { January: [5] },
      })

      expect(parseImportHolidaysCsv('2026-12-16, Victory Day\n2026-03-26, Independence, Day')).toEqual([
        { date: '2026-12-16', name: 'Victory Day' },
        { date: '2026-03-26', name: 'Independence, Day' },
      ])
    })
  })

  describe('Module, Detail & Form Configs', () => {
    it('configures CALENDAR_CONFIG, tab configs, and CALENDAR_DETAIL_CONFIG', () => {
      expect(CALENDAR_CONFIG.featureName).toBe('planning-calendar')
      expect(CALENDAR_CONFIG.companyParamKey).toBe('company_id')
      expect(CALENDAR_CONFIG.filterKeys).toEqual(['erp_pf_calendar_type'])
      expect(CALENDAR_HOLIDAYS_TAB.key).toBe('calendar_holidays')
      expect(CALENDAR_SHIFTS_TAB.key).toBe('calendar_shifts')

      const sample = {
        id: 1,
        name: 'HQ Standard',
        calendar_type: 'standard',
        timezone: 'Asia/Dhaka',
        is_default: true,
        workdays: [{ weekday: 0, is_working: true }],
        holidays: [{ id: 1, date: '2026-12-16', name: 'Victory Day' }],
        shifts: [],
      }
      expect(CALENDAR_DETAIL_CONFIG.title(sample)).toBe('HQ Standard')
      expect(CALENDAR_DETAIL_CONFIG.stats(sample)).toHaveLength(4)
      expect(CALENDAR_DETAIL_CONFIG.sections(sample)[0].fields.length).toBeGreaterThanOrEqual(6)
    })

    it('validates calendar, holiday, shift, and import schemas & transforms payloads', () => {
      expect(
        calendarCreateSchema.safeParse({
          company: 'c-1',
          name: 'Site 6-day',
          calendar_type: 'standard',
        }).success
      ).toBe(true)
      expect(calendarCreateSchema.safeParse({ company: '', name: '' }).success).toBe(false)
      expect(calendarEditSchema.safeParse({ name: 'Site 6-day', calendar_type: 'shift' }).success).toBe(true)

      const formCfg = buildCalendarFormConfig({ defaultCompanyId: 'c-1' })
      const companyField = formCfg.fields.find((f) => f.name === 'company')
      expect(companyField.editDisabled).toBe(true)
      expect(companyField.hidden).toBeUndefined()

      expect(
        formCfg.transformSubmit(
          { company: 'c-1', name: ' HQ ', calendar_type: 'standard', timezone: '', is_default: true, description: '' },
          { isEdit: false }
        )
      ).toEqual({
        company: 'c-1',
        name: 'HQ',
        calendar_type: 'standard',
        timezone: 'Asia/Dhaka',
        is_default: true,
        description: '',
      })

      expect(
        formCfg.transformSubmit(
          { company: 'c-1', name: ' HQ ', calendar_type: 'shift', timezone: 'UTC', is_default: false, description: 'x' },
          { isEdit: true }
        )
      ).toEqual({
        name: 'HQ',
        calendar_type: 'shift',
        timezone: 'UTC',
        is_default: false,
        description: 'x',
      })

      expect(calendarHolidaySchema.safeParse({ date: '2026-12-16', name: 'Victory Day' }).success).toBe(true)
      expect(
        CALENDAR_HOLIDAY_FORM_CONFIG.transformSubmit({
          date: '2026-12-16',
          name: ' Victory Day ',
          recurring: true,
          is_working_override: false,
        })
      ).toEqual({
        date: '2026-12-16',
        name: 'Victory Day',
        recurring: true,
        is_working_override: false,
      })

      expect(
        calendarShiftSchema.safeParse({ shift_name: 'Morning', start_time: '08:00', end_time: '16:00' }).success
      ).toBe(true)
      expect(
        CALENDAR_SHIFT_FORM_CONFIG.transformSubmit({
          shift_name: ' Morning ',
          start_time: '08:00',
          end_time: '16:00',
        })
      ).toEqual({
        shift_name: 'Morning',
        start_time: '08:00',
        end_time: '16:00',
        hours: 8,
      })

      expect(importHolidaysSchema.safeParse({ from_hrm: true, raw: '' }).success).toBe(true)
      expect(importHolidaysSchema.safeParse({ from_hrm: false, raw: '' }).success).toBe(false)
      expect(
        importHolidaysSchema.safeParse({ from_hrm: false, raw: '2026-12-16, Victory Day' }).success
      ).toBe(true)
    })
  })
})
