import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import { http } from '@/utils/httpClient';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { OVERTIME_TYPE_CONFIG } from '../config/module.config';
import { overtimeTypeDetailConfig, OVERTIME_TYPE_DETAILS_ACTIONS } from '../config/detail.config';
import {
  CALCULATION_TYPE_CHOICES,
  CALCULATION_TYPE_META,
  overtimeTypeSchema,
  buildOvertimeTypePayload,
} from '../config/form.config';
import { overtimeTypeApi } from '../utils/overtimeTypeApi';
import { useOvertimeTypeTableConfig } from '../hooks/useOvertimeTypeTableConfig';
import CreateEditOvertimeTypeModal from '../modals/CreateEditOvertimeTypeModal';
import ViewOvertimeTypeModal from '../modals/ViewOvertimeTypeModal';
import OvertimeTypeTab from '../OvertimeTypeTab';

describe('Overtime Type Module Contracts (Archetype A Tab)', () => {
  // 1. Validate Module Config
  testModuleConfig(OVERTIME_TYPE_CONFIG);

  it('registers overtime-type metadata, modal-only navigation, and guidance aliases cleanly', () => {
    expect(OVERTIME_TYPE_CONFIG.featureName).toBe('overtime-type');
    expect(OVERTIME_TYPE_CONFIG.apiBasePath).toBe('/api/service_attendance/overtime-type');
    expect(OVERTIME_TYPE_CONFIG.guideId).toBe('overtime.type');
    expect(OVERTIME_TYPE_CONFIG.formGuideId).toBe('overtime.type.form');
    expect(OVERTIME_TYPE_CONFIG.guideFilterAliases).toEqual({
      company: 'overtime.type.filter.company',
    });
    expect(OVERTIME_TYPE_CONFIG.hasDetailsPage).toBe(false);
    expect(OVERTIME_TYPE_CONFIG.isNavigation).toBe(false);
    expect(OVERTIME_TYPE_CONFIG.createLabel).toBe('Add Overtime Type');
  });

  // 2. Validate Standard CRUD API Contract
  testCrudApi(overtimeTypeApi, {
    basePath: OVERTIME_TYPE_CONFIG.apiBasePath,
    methods: ['get', 'create', 'update'],
  });

  describe('Overtime Type Domain API Endpoints', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it('calls /utils/ with normalized company_id param', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ companies: [] });
      await overtimeTypeApi.getUtils({ companyId: 4 });
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/overtime-type/utils/',
        { params: { company_id: 4 } }
      );
    });

    it('calls /fetch-all/ with normalized query params', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ results: [], count: 0 });
      await overtimeTypeApi.get({ companyId: 2, page: 1, pageSize: 20, search: 'Holiday' });
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/overtime-type/fetch-all/',
        { params: { company_id: 2, page: 1, page_size: 20, search: 'Holiday' } }
      );
    });

    it('calls /delete/ with DELETE', async () => {
      const spy = vi.spyOn(http, 'delete').mockResolvedValueOnce(null);
      await overtimeTypeApi.delete(11);
      expect(spy).toHaveBeenCalledWith('/api/service_attendance/overtime-type/11/delete/');
    });

    it('calls /history/ and /model-history/ for audit trails', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValue([]);
      await overtimeTypeApi.getHistory(11);
      expect(spy).toHaveBeenCalledWith('/api/service_attendance/overtime-type/11/history/');
      await overtimeTypeApi.getHistory();
      expect(spy).toHaveBeenCalledWith('/api/service_attendance/overtime-type/model-history/');
      await overtimeTypeApi.getModelHistory();
      expect(spy).toHaveBeenCalledWith('/api/service_attendance/overtime-type/model-history/');
    });
  });

  // 3. Validate Zod Schema & Payload Builder
  testZodSchema(overtimeTypeSchema, {
    validPayload: {
      company: '1',
      overtime_name: 'Holiday Overtime',
      calculation_type: 'HOURLY',
      rate_multiplier: 1.5,
      is_active: true,
      description: 'Paid on public holidays',
    },
    invalidCases: [
      {
        description: 'missing overtime name',
        payload: {
          company: '1',
          overtime_name: '   ',
          calculation_type: 'HOURLY',
          rate_multiplier: 1.5,
        },
        expectedPath: 'overtime_name',
      },
      {
        description: 'zero rate multiplier',
        payload: {
          company: '1',
          overtime_name: 'Regular OT',
          calculation_type: 'HOURLY',
          rate_multiplier: 0,
        },
        expectedPath: 'rate_multiplier',
      },
      {
        description: 'rate multiplier exceeding 10',
        payload: {
          company: '1',
          overtime_name: 'Regular OT',
          calculation_type: 'DAILY',
          rate_multiplier: 12,
        },
        expectedPath: 'rate_multiplier',
      },
      {
        description: 'invalid calculation type',
        payload: {
          company: '1',
          overtime_name: 'Regular OT',
          calculation_type: 'WEEKLY',
          rate_multiplier: 1.5,
        },
        expectedPath: 'calculation_type',
      },
      {
        description: 'blank rate multiplier string',
        payload: {
          company: '1',
          overtime_name: 'Regular OT',
          calculation_type: 'HOURLY',
          rate_multiplier: '',
        },
        expectedPath: 'rate_multiplier',
      },
    ],
  });

  it('produces clean Zod v4 messages for blank rate_multiplier and invalid calculation_type', () => {
    const blankRate = overtimeTypeSchema.safeParse({
      company: '1',
      overtime_name: 'Regular OT',
      calculation_type: 'HOURLY',
      rate_multiplier: '',
    });
    expect(blankRate.success).toBe(false);
    expect(blankRate.error.issues[0].message).toBe('Rate multiplier is required');

    const badCalc = overtimeTypeSchema.safeParse({
      company: '1',
      overtime_name: 'Regular OT',
      calculation_type: 'WEEKLY',
      rate_multiplier: 1.5,
    });
    expect(badCalc.success).toBe(false);
    expect(badCalc.error.issues[0].message).toBe('Calculation type is required');
  });

  it('builds exact backend payload contract and exposes calculation choices', () => {
    expect(CALCULATION_TYPE_CHOICES.map((c) => c.value)).toEqual(['HOURLY', 'DAILY', 'MULTIPLIER']);
    expect(CALCULATION_TYPE_META.MULTIPLIER.label).toBe('Salary Multiplier');

    const parsed = overtimeTypeSchema.parse({
      company: '5',
      overtime_name: '  Weekend Overtime  ',
      calculation_type: 'MULTIPLIER',
      rate_multiplier: '2.00',
      is_active: false,
      description: 'Double pay on weekends',
    });

    expect(buildOvertimeTypePayload(parsed)).toEqual({
      company: 5,
      overtime_name: 'Weekend Overtime',
      calculation_type: 'MULTIPLIER',
      rate_multiplier: 2,
      is_active: false,
      description: 'Double pay on weekends',
    });
  });

  // 4. Detail Config SSOT & Table Hook Contract
  it('shares detailsActions SSOT with module config', () => {
    expect(OVERTIME_TYPE_DETAILS_ACTIONS).toBe(OVERTIME_TYPE_CONFIG.detailsActions);
    expect(overtimeTypeDetailConfig.actions).toBe(OVERTIME_TYPE_CONFIG.detailsActions);
  });

  it('returns only { columns } from useOvertimeTypeTableConfig (Actions Inheritance Protocol)', () => {
    let result;
    function Harness() {
      result = useOvertimeTypeTableConfig();
      return null;
    }
    renderToStaticMarkup(<Harness />);

    expect(Object.keys(result)).toEqual(['columns']);
    expect(result.columns.map((c) => c.key)).toEqual([
      'overtime_name',
      'company_name',
      'calculation_type',
      'rate_multiplier',
      'is_active',
      'description',
    ]);

    const nameHtml = renderToStaticMarkup(
      result.columns[0].render(null, { overtime_name: 'Holiday OT' })
    );
    expect(nameHtml).toContain('text-body');
    expect(nameHtml).not.toContain('text-dark');
  });

  // 5. Component Exports Contract
  it('exports valid React tab and modal components', () => {
    expect(typeof OvertimeTypeTab).toBe('function');
    expect(typeof CreateEditOvertimeTypeModal).toBe('function');
    expect(typeof ViewOvertimeTypeModal).toBe('function');
  });
});
