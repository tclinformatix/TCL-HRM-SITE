import { describe, it, expect, vi, beforeEach } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { http } from '@/utils/httpClient';

import { ATTENDANCE_SETTINGS_CONFIG } from '../config/module.config';
import {
  attendanceSettingsApi,
  locationAttendanceSettingsApi,
} from '../utils/attendanceSettingsApi';
import {
  attendanceSettingsSchema,
  editAttendanceSettingsSchema,
  punchWindowSchema,
} from '../schemas/attendanceSettingsSchema';
import {
  DEFAULT_PUNCH_WINDOW,
  punchWindowFromRecord,
  formatPunchLimit,
} from '../components/PunchWindowFields';

describe('Attendance Settings Module (Refactored)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Generalized Config Contract Test
  testModuleConfig(ATTENDANCE_SETTINGS_CONFIG);

  it('declares guideId SSOT in module config', () => {
    expect(ATTENDANCE_SETTINGS_CONFIG.guideId).toBe('attendance-settings');
  });

  // 2. Generalized API Contract Test
  testCrudApi(attendanceSettingsApi, {
    basePath: ATTENDANCE_SETTINGS_CONFIG.apiBasePath,
    methods: ['create', 'update', 'delete'],
  });

  // 3. Specialized Attendance Settings API Endpoints
  describe('Specialized Attendance Settings API Endpoints', () => {
    it('fetches utils data via GET /utils/', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({
        tracking_methods: {},
        day_choices: {},
      });
      const res = await attendanceSettingsApi.getUtils({ static: 'true' });
      expect(spy).toHaveBeenCalledWith(
        `${ATTENDANCE_SETTINGS_CONFIG.apiBasePath}/utils/`,
        expect.objectContaining({ params: { static: 'true' } })
      );
      expect(res).toEqual({ tracking_methods: {}, day_choices: {} });
    });

    it('fetches company settings via GET /get-attendance-settings/?company_id=1', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce([
        { id: 10, company: 1, standard_work_hours: 8 },
      ]);
      const res = await attendanceSettingsApi.getCompanySettings(1);
      expect(spy).toHaveBeenCalledWith(
        `${ATTENDANCE_SETTINGS_CONFIG.apiBasePath}/get-attendance-settings/`,
        expect.objectContaining({ params: { company_id: 1 } })
      );
      expect(res).toEqual({ id: 10, company: 1, standard_work_hours: 8 });
    });

    it('returns null when getCompanySettings is called without companyId', async () => {
      const res = await attendanceSettingsApi.getCompanySettings(null);
      expect(res).toBeNull();
    });

    it('returns null when getCompanySettings encounters a 404 (unconfigured company)', async () => {
      vi.spyOn(http, 'get').mockRejectedValueOnce({
        response: { status: 404, data: { error: 'No Attendance Settings configured for the given company.' } },
      });
      const res = await attendanceSettingsApi.getCompanySettings(1);
      expect(res).toBeNull();
    });

    it('fetches record history via GET /:id/history/', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce([{ id: 1, action: 'update' }]);
      const res = await attendanceSettingsApi.getHistory(5);
      expect(spy).toHaveBeenCalledWith(
        `${ATTENDANCE_SETTINGS_CONFIG.apiBasePath}/5/history/`
      );
      expect(res).toEqual([{ id: 1, action: 'update' }]);
    });

    it('fetches model history via GET /model-history/', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce([{ id: 1 }]);
      const res = await attendanceSettingsApi.getModelHistory();
      expect(spy).toHaveBeenCalledWith(
        `${ATTENDANCE_SETTINGS_CONFIG.apiBasePath}/model-history/`
      );
      expect(res).toEqual([{ id: 1 }]);
    });
  });

  // 4. Location Punch Window Override API Endpoints
  describe('Location Attendance Settings API Endpoints', () => {
    const LOC_BASE = '/api/service_attendance/attendance-location-settings';

    it('returns empty array when list is called without companyId', async () => {
      expect(await locationAttendanceSettingsApi.list('')).toEqual([]);
    });

    it('calls list, create, update, and delete on attendance-location-settings', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce([{ location: 2 }]);
      const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({ id: 11 });
      const patchSpy = vi.spyOn(http, 'patch').mockResolvedValueOnce({ id: 11 });
      const deleteSpy = vi.spyOn(http, 'delete').mockResolvedValueOnce(null);

      await locationAttendanceSettingsApi.list(3);
      expect(getSpy).toHaveBeenCalledWith(`${LOC_BASE}/list/`, { params: { company_id: 3 } });

      const payload = { company: 3, location: 2, punch_before_shift_minutes: 30, day_start_time: '04:00' };
      await locationAttendanceSettingsApi.create(payload);
      expect(postSpy).toHaveBeenCalledWith(`${LOC_BASE}/create/`, payload);

      await locationAttendanceSettingsApi.update(11, { punch_after_shift_minutes: 90 });
      expect(patchSpy).toHaveBeenCalledWith(`${LOC_BASE}/11/update/`, { punch_after_shift_minutes: 90 });

      await locationAttendanceSettingsApi.delete(11);
      expect(deleteSpy).toHaveBeenCalledWith(`${LOC_BASE}/11/delete/`);
    });
  });

  // 5. Generalized Zod Schema Validation Test
  testZodSchema(attendanceSettingsSchema, {
    validPayload: {
      company: '1',
      standard_work_hours: 8,
      week_start_date: 'monday',
      working_days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
      tracking_methods: ['web', 'biometric'],
      overtime_enabled: true,
      geolocation_required: false,
      strict_attendance: false,
      auto_lock_enabled: true,
      lock_day_of_month: 5,
    },
    invalidCases: [
      {
        description: 'missing company',
        payload: {
          company: '',
          standard_work_hours: 8,
          working_days: ['monday'],
          tracking_methods: ['web'],
        },
        expectedPath: 'company',
        expectedError: 'required',
      },
      {
        description: 'standard work hours > 24',
        payload: {
          company: '1',
          standard_work_hours: 25,
          working_days: ['monday'],
          tracking_methods: ['web'],
        },
        expectedPath: 'standard_work_hours',
        expectedError: '24',
      },
      {
        description: 'standard work hours < 1',
        payload: {
          company: '1',
          standard_work_hours: 0,
          working_days: ['monday'],
          tracking_methods: ['web'],
        },
        expectedPath: 'standard_work_hours',
        expectedError: '1',
      },
      {
        description: 'empty working days',
        payload: {
          company: '1',
          standard_work_hours: 8,
          working_days: [],
          tracking_methods: ['web'],
        },
        expectedPath: 'working_days',
        expectedError: 'at least one',
      },
      {
        description: 'empty tracking methods',
        payload: {
          company: '1',
          standard_work_hours: 8,
          working_days: ['monday'],
          tracking_methods: [],
        },
        expectedPath: 'tracking_methods',
        expectedError: 'at least one',
      },
      {
        description: 'lock day of month > 31',
        payload: {
          company: '1',
          standard_work_hours: 8,
          working_days: ['monday'],
          tracking_methods: ['web'],
          lock_day_of_month: 32,
        },
        expectedPath: 'lock_day_of_month',
        expectedError: 'between 1 and 31',
      },
    ],
  });

  // 6. Edit Schema Validation Isolation
  it('allows edit schema without company selection', () => {
    const res = editAttendanceSettingsSchema.safeParse({
      standard_work_hours: 8,
      working_days: ['monday', 'tuesday'],
      tracking_methods: ['web'],
      auto_lock_enabled: false,
    });
    expect(res.success).toBe(true);
  });

  // 7. Punch Window Schema & Formatting Helpers
  testZodSchema(punchWindowSchema, {
    validPayload: {
      punch_before_shift_minutes: 60,
      punch_after_shift_minutes: null,
      day_start_time: '04:00',
    },
    invalidCases: [
      {
        description: 'negative before-shift minutes',
        payload: {
          punch_before_shift_minutes: -5,
          punch_after_shift_minutes: null,
          day_start_time: '00:00',
        },
        expectedPath: 'punch_before_shift_minutes',
      },
      {
        description: 'after-shift minutes exceeding 24 hours (1440)',
        payload: {
          punch_before_shift_minutes: null,
          punch_after_shift_minutes: 1500,
          day_start_time: '00:00',
        },
        expectedPath: 'punch_after_shift_minutes',
      },
      {
        description: 'malformed day_start_time',
        payload: {
          punch_before_shift_minutes: null,
          punch_after_shift_minutes: null,
          day_start_time: 'invalid',
        },
        expectedPath: 'day_start_time',
      },
    ],
  });

  it('normalizes and formats punch window values cleanly', () => {
    expect(punchWindowFromRecord(null)).toEqual(DEFAULT_PUNCH_WINDOW);
    expect(
      punchWindowFromRecord({
        punch_before_shift_minutes: 90,
        punch_after_shift_minutes: 0,
        day_start_time: '04:30:00',
      })
    ).toEqual({
      punch_before_shift_minutes: 90,
      punch_after_shift_minutes: 0,
      day_start_time: '04:30',
    });

    expect(formatPunchLimit(null, 'before')).toBe('Any time');
    expect(formatPunchLimit(0, 'before')).toBe('From shift start');
    expect(formatPunchLimit(0, 'after')).toBe('Until shift end');
    expect(formatPunchLimit(90, 'before')).toBe('1h 30m before shift');
    expect(formatPunchLimit(45, 'after')).toBe('45m after shift');
  });
});
