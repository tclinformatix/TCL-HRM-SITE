import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import { http } from '@/utils/httpClient';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { COMPANY_HOLIDAY_CONFIG } from '../config/module.config';
import {
  companyHolidayDetailConfig,
  COMPANY_HOLIDAY_DETAILS_ACTIONS,
} from '../config/detail.config';
import {
  DAYS_OF_WEEK,
  resolveHolidayTypeMeta,
  formatWeekdayCsv,
  createCompanyHolidaySchema,
  editCompanyHolidaySchema,
  buildCompanyHolidayCreatePayload,
  buildCompanyHolidayUpdatePayload,
} from '../config/form.config';
import { companyHolidayApi } from '../utils/companyHolidayApi';
import { useCompanyHolidayTableConfig } from '../hooks/useCompanyHolidayTableConfig';
import CreateCompanyHolidayModal from '../modals/CreateCompanyHolidayModal';
import EditCompanyHolidayModal from '../modals/EditCompanyHolidayModal';
import ViewCompanyHolidayModal from '../modals/ViewCompanyHolidayModal';
import CompanyHolidayTab from '../CompanyHolidayTab';

describe('Company Holiday Module Contracts (Archetype A Tab)', () => {
  // 1. Validate Module Config
  testModuleConfig(COMPANY_HOLIDAY_CONFIG);

  it('registers company-holiday metadata, filters, and guidance aliases cleanly', () => {
    expect(COMPANY_HOLIDAY_CONFIG.featureName).toBe('company-holiday');
    expect(COMPANY_HOLIDAY_CONFIG.apiBasePath).toBe('/api/service_attendance/company-holiday');
    expect(COMPANY_HOLIDAY_CONFIG.filterKeys).toEqual(['location']);
    expect(COMPANY_HOLIDAY_CONFIG.guideId).toBe('holiday.company');
    expect(COMPANY_HOLIDAY_CONFIG.guideFilterAliases).toEqual({
      company: 'holiday.company.filter.company',
      location: 'holiday.company.filter.location',
    });
    expect(COMPANY_HOLIDAY_CONFIG.hasDetailsPage).toBe(false);
    expect(COMPANY_HOLIDAY_CONFIG.isNavigation).toBe(false);
    expect(COMPANY_HOLIDAY_CONFIG.createLabel).toBe('Add Holiday');
  });

  // 2. Validate Standard CRUD API Contract
  testCrudApi(companyHolidayApi, {
    basePath: COMPANY_HOLIDAY_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  describe('Company Holiday Domain API Endpoints', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it('calls /utils/ with normalized company_id param', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ companies: [] });
      await companyHolidayApi.getUtils({ companyId: 3, location: 'true' });
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/company-holiday/utils/',
        { params: { company_id: 3, location: 'true' } }
      );
    });

    it('calls /fetch-all/ and /:id/details/ with exact backend paths', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ results: [], count: 0 });
      await companyHolidayApi.get({ companyId: 3, location_id: 7, page: 1, pageSize: 20 });
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/company-holiday/fetch-all/',
        { params: { company_id: 3, location_id: 7, page: 1, page_size: 20 } }
      );

      spy.mockResolvedValueOnce({ id: 9, name: 'Victory Day' });
      await companyHolidayApi.details(9);
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/company-holiday/9/details/',
        { params: {} }
      );
    });

    it('calls /delete/, /history/, and /model-history/', async () => {
      const delSpy = vi.spyOn(http, 'delete').mockResolvedValueOnce(null);
      await companyHolidayApi.delete(9);
      expect(delSpy).toHaveBeenCalledWith('/api/service_attendance/company-holiday/9/delete/');

      const getSpy = vi.spyOn(http, 'get').mockResolvedValue([]);
      await companyHolidayApi.getHistory(9);
      expect(getSpy).toHaveBeenCalledWith('/api/service_attendance/company-holiday/9/history/');
      await companyHolidayApi.getHistory();
      expect(getSpy).toHaveBeenCalledWith('/api/service_attendance/company-holiday/model-history/');
      getSpy.mockClear();
      await companyHolidayApi.getModelHistory();
      expect(getSpy).toHaveBeenCalledTimes(1);
      expect(getSpy).toHaveBeenCalledWith(
        '/api/service_attendance/company-holiday/model-history/',
        { params: {} }
      );
    });
  });

  // 3. Validate Zod Schema & Payload Builders
  testZodSchema(createCompanyHolidaySchema, {
    validPayload: {
      company: '1',
      location: '2',
      name: 'Independence Day',
      date: '2026-03-26',
      end_date: '2026-03-26',
      description: 'National holiday',
      is_recurring_weekly: false,
      is_recurring_monthly: false,
      is_recurring_yearly: true,
    },
    invalidCases: [
      {
        description: 'missing holiday name',
        payload: {
          company: '1',
          name: '   ',
          date: '2026-03-26',
          end_date: '2026-03-26',
        },
        expectedPath: 'name',
      },
      {
        description: 'weekly holiday without non-working days',
        payload: {
          company: '1',
          name: 'Weekend',
          is_recurring_weekly: true,
          non_working_days: '',
        },
        expectedPath: 'non_working_days',
      },
      {
        description: 'end date earlier than start date',
        payload: {
          company: '1',
          name: 'Festival',
          date: '2026-04-15',
          end_date: '2026-04-10',
        },
        expectedPath: 'end_date',
      },
      {
        description: 'multiple recurring flags selected simultaneously',
        payload: {
          company: '1',
          name: 'Bad Recurrence',
          is_recurring_weekly: true,
          is_recurring_yearly: true,
          non_working_days: 'friday',
        },
        expectedPath: 'is_recurring_weekly',
      },
    ],
  });

  it('builds exact backend create/update payloads and formats holiday helpers', () => {
    expect(DAYS_OF_WEEK).toHaveLength(7);
    expect(formatWeekdayCsv('friday,saturday')).toBe('Friday, Saturday');
    expect(resolveHolidayTypeMeta({ is_recurring_weekly: true }).label).toBe('Weekly');
    expect(resolveHolidayTypeMeta({}).label).toBe('One-time');

    const weeklyParsed = createCompanyHolidaySchema.parse({
      company: '4',
      location: '',
      name: '  Weekend  ',
      date: '2026-04-15',
      end_date: '2026-04-12',
      is_recurring_weekly: true,
      non_working_days: 'friday,saturday',
      description: 'Company weekend',
    });

    expect(buildCompanyHolidayCreatePayload(weeklyParsed)).toEqual({
      company: 4,
      location: null,
      name: 'Weekend',
      date: '',
      end_date: '',
      description: 'Company weekend',
      is_recurring_weekly: true,
      is_recurring_monthly: false,
      is_recurring_yearly: false,
      recurring_weekly: 0,
      recurring_monthly: 0,
      recurring_yearly: 0,
      non_working_days: 'friday,saturday',
    });

    const editParsed = editCompanyHolidaySchema.parse({
      location: '8',
      name: 'Eid Holiday',
      date: '2026-05-01',
      end_date: '2026-05-03',
      is_recurring_weekly: false,
      is_recurring_monthly: false,
      is_recurring_yearly: false,
      description: 'Three days',
    });

    const updatePayload = buildCompanyHolidayUpdatePayload(editParsed);
    expect(updatePayload).not.toHaveProperty('company');
    expect(updatePayload).toMatchObject({
      location: 8,
      name: 'Eid Holiday',
      date: '2026-05-01',
      end_date: '2026-05-03',
      non_working_days: '',
    });
  });

  // 4. Detail Config SSOT & Table Hook Contract
  it('shares detailsActions SSOT with module config', () => {
    expect(COMPANY_HOLIDAY_DETAILS_ACTIONS).toBe(COMPANY_HOLIDAY_CONFIG.detailsActions);
    expect(companyHolidayDetailConfig.actions).toBe(COMPANY_HOLIDAY_CONFIG.detailsActions);
  });

  it('returns only { columns } from useCompanyHolidayTableConfig (Actions Inheritance Protocol)', () => {
    let result;
    function Harness() {
      result = useCompanyHolidayTableConfig();
      return null;
    }
    renderToStaticMarkup(<Harness />);

    expect(Object.keys(result)).toEqual(['columns']);
    expect(result.columns.map((c) => c.key)).toEqual([
      'name',
      'company',
      'location',
      'type',
      'date',
      'description',
    ]);

    const nameCol = result.columns.find((c) => c.key === 'name');
    const locCol = result.columns.find((c) => c.key === 'location');
    const dateCol = result.columns.find((c) => c.key === 'date');

    const nameHtml = renderToStaticMarkup(nameCol.render(null, { name: 'Victory Day' }));
    expect(nameHtml).toContain('text-body');
    expect(nameHtml).not.toContain('text-dark');

    const locHtml = renderToStaticMarkup(
      locCol.render(null, { location_info: { name: 'Dhaka HQ' } })
    );
    expect(locHtml).toContain('Dhaka HQ');

    const singleDayHtml = renderToStaticMarkup(
      dateCol.render(null, { date: '2026-03-26', end_date: '2026-03-26' })
    );
    expect(singleDayHtml).not.toContain('to ');
  });

  // 5. Component Exports Contract
  it('exports valid React tab and modal components', () => {
    expect(typeof CompanyHolidayTab).toBe('function');
    expect(typeof CreateCompanyHolidayModal).toBe('function');
    expect(typeof EditCompanyHolidayModal).toBe('function');
    expect(typeof ViewCompanyHolidayModal).toBe('function');
  });
});
