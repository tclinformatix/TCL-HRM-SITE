import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import { http } from '@/utils/httpClient';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { WORKSHIFTS_CONFIG } from '../config/module.config';
import {
  workShiftDetailConfig,
  WORKSHIFTS_DETAILS_ACTIONS,
  formatNamedRelation,
} from '../config/detail.config';
import {
  workShiftSchema,
  editWorkShiftSchema,
  buildWorkShiftPayload,
  normalizeTimeToSeconds,
} from '../config/form.config';
import { workShiftApi } from '../utils/workShiftApi';
import { useWorkShiftTableConfig } from '../hooks/useWorkShiftTableConfig';
import { useAssignedEmployeesTableConfig } from '../hooks/useAssignedEmployeesTableConfig';
import CreateWorkShiftModal from '../modals/CreateWorkShiftModal';
import EditWorkShiftModal from '../modals/EditWorkShiftModal';
import WorkShiftsPage from '../page';
import WorkShiftDetailsPage from '../[id]/page';

describe('Work Shifts Module Contracts (Archetype A)', () => {
  // 1. Validate Module Config
  testModuleConfig(WORKSHIFTS_CONFIG);

  it('registers workshifts metadata, filters, and guidance config cleanly', () => {
    expect(WORKSHIFTS_CONFIG.featureName).toBe('workshifts');
    expect(WORKSHIFTS_CONFIG.apiBasePath).toBe('/api/service_attendance/workshifts');
    expect(WORKSHIFTS_CONFIG.filterKeys).toEqual(['location', 'department']);
    expect(WORKSHIFTS_CONFIG.guideId).toBe('workshifts');
    expect(WORKSHIFTS_CONFIG.hasDetailsPage).toBe(true);
  });

  // 2. Validate Standard CRUD API Contract
  testCrudApi(workShiftApi, {
    basePath: WORKSHIFTS_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update'],
  });

  describe('Work Shift Domain API Endpoints', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it('calls /utils/ with normalized company_id param', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ companies: [] });
      await workShiftApi.getUtils({ companyId: 5, location: 'true' });
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/workshifts/utils/',
        { params: { company_id: 5, location: 'true' } }
      );
    });

    it('calls /fetch-all/ for list queries', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ results: [], count: 0 });
      await workShiftApi.get({ companyId: 3, page: 1, pageSize: 10, location_id: 9 });
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/workshifts/fetch-all/',
        { params: { company_id: 3, page: 1, page_size: 10, location_id: 9 } }
      );
    });

    it('calls /delete/ with DELETE', async () => {
      const spy = vi.spyOn(http, 'delete').mockResolvedValueOnce(null);
      await workShiftApi.delete(14);
      expect(spy).toHaveBeenCalledWith('/api/service_attendance/workshifts/14/delete/');
    });

    it('calls /history/ and /model-history/ for audit trails', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValue([]);
      await workShiftApi.getHistory(14);
      expect(spy).toHaveBeenCalledWith('/api/service_attendance/workshifts/14/history/');
      await workShiftApi.getHistory();
      expect(spy).toHaveBeenCalledWith('/api/service_attendance/workshifts/model-history/');
      await workShiftApi.getModelHistory();
      expect(spy).toHaveBeenCalledWith('/api/service_attendance/workshifts/model-history/');
    });

    it('calls /fetch-workshift-employees/ with pagination and search', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ results: [], count: 0 });
      await workShiftApi.fetchEmployees({ workShiftId: 7, page: 2, page_size: 20, search: 'ali' });
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/workshifts/7/fetch-workshift-employees/',
        { params: { page: 2, page_size: 20, search: 'ali' } }
      );
    });
  });

  // 3. Validate Zod Schema & Payload Builders
  testZodSchema(workShiftSchema, {
    validPayload: {
      company: '1',
      location: '2',
      department: '3',
      name: 'Morning Shift',
      start_time: '09:00',
      end_time: '18:00',
      break_duration_minutes: 60,
      grace_period_minutes: 15,
      repeat_late_schedule: 3,
      flexible_hours: false,
      is_night_shift: false,
    },
    invalidCases: [
      {
        description: 'missing shift name',
        payload: {
          company: '1',
          location: '2',
          department: '3',
          name: '   ',
          start_time: '09:00',
          end_time: '18:00',
        },
        expectedPath: 'name',
      },
      {
        description: 'missing location',
        payload: {
          company: '1',
          location: '',
          department: '3',
          name: 'Day Shift',
          start_time: '09:00',
          end_time: '18:00',
        },
        expectedPath: 'location',
      },
      {
        description: 'negative break duration',
        payload: {
          company: '1',
          location: '2',
          department: '3',
          name: 'Day Shift',
          start_time: '09:00',
          end_time: '18:00',
          break_duration_minutes: -5,
        },
        expectedPath: 'break_duration_minutes',
      },
      {
        description: 'grace period exceeding 120 minutes',
        payload: {
          company: '1',
          location: '2',
          department: '3',
          name: 'Day Shift',
          start_time: '09:00',
          end_time: '18:00',
          grace_period_minutes: 150,
        },
        expectedPath: 'grace_period_minutes',
      },
    ],
  });

  it('normalizes time strings and builds backend array payload contract', () => {
    expect(normalizeTimeToSeconds('09:00')).toBe('09:00:00');
    expect(normalizeTimeToSeconds('09:00:30')).toBe('09:00:30');

    const parsed = editWorkShiftSchema.parse({
      company: '1',
      location: '2',
      department: '3',
      name: '  Night Shift  ',
      start_time: '22:00',
      end_time: '06:00',
      break_duration_minutes: '45',
      grace_period_minutes: '10',
      repeat_late_schedule: '2',
      flexible_hours: true,
      is_night_shift: true,
    });

    expect(buildWorkShiftPayload(parsed)).toEqual({
      company: [1],
      location: [2],
      department: [3],
      name: 'Night Shift',
      start_time: '22:00:00',
      end_time: '06:00:00',
      break_duration_minutes: 45,
      flexible_hours: true,
      grace_period_minutes: 10,
      is_night_shift: true,
      repeat_late_schedule: 2,
    });
  });

  // 4. Detail Config & Table Hooks Contracts
  it('shares detailsActions SSOT with module config and preserves specs guide anchor', () => {
    expect(WORKSHIFTS_DETAILS_ACTIONS).toBe(WORKSHIFTS_CONFIG.detailsActions);
    expect(workShiftDetailConfig.actions).toBe(WORKSHIFTS_CONFIG.detailsActions);
    expect(workShiftDetailConfig.guideId).toBe('workshifts/detail');
    expect(workShiftDetailConfig.sections[0].guideAnchor).toBe('workshifts/detail.specs');
  });

  it('formats relation names with fallback and multi-item joining', () => {
    expect(formatNamedRelation([{ name: 'HQ' }], [])).toBe('HQ');
    expect(formatNamedRelation([], [{ name: 'Fallback Co' }])).toBe('Fallback Co');
    expect(formatNamedRelation([{ name: 'Site A' }, { name: 'Site B' }], [])).toBe('Site A, Site B');
    expect(formatNamedRelation([], [])).toBe('—');
  });

  it('returns only { columns } from table config hooks (Actions Inheritance Protocol)', () => {
    let listResult;
    let empResult;
    function Harness() {
      listResult = useWorkShiftTableConfig({ basePath: WORKSHIFTS_CONFIG.basePath });
      empResult = useAssignedEmployeesTableConfig();
      return null;
    }
    renderToStaticMarkup(<Harness />);

    expect(Object.keys(listResult)).toEqual(['columns']);
    expect(listResult.columns.map((c) => c.key)).toContain('name');
    expect(listResult.columns.map((c) => c.key)).toContain('time_window');
    expect(Object.keys(empResult)).toEqual(['columns']);
    expect(empResult.columns.map((c) => c.key)).toEqual([
      'employee_id',
      'name',
      'department',
      'designation',
    ]);
  });

  // 5. Component Exports Contract
  it('exports valid React page and modal components', () => {
    expect(typeof WorkShiftsPage).toBe('function');
    expect(typeof WorkShiftDetailsPage).toBe('function');
    expect(typeof CreateWorkShiftModal).toBe('function');
    expect(typeof EditWorkShiftModal).toBe('function');
  });
});
