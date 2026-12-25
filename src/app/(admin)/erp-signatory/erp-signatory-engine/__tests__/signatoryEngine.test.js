import { describe, it, expect, vi, beforeEach } from 'vitest';
import { erpHttp, DROPDOWN_REGISTRY, parseDropdownOptions } from '@/core';
import { testModuleConfig, testCrudApi, testZodSchema } from '@/__tests__/testKit';
import { SIGNATORY_ENGINE_CONFIG } from '../config/module.config';
import {
  createEngineSchema,
  editEngineSchema,
  buildEngineCreatePayload,
  buildEngineUpdatePayload,
  mapEngineRecordToFormValues,
} from '../config/form.config';
import {
  signatoryEngineApi,
  SIGNATORY_ENGINE_BASE_PATH,
  SIGNATORY_ENGINE_UTILS_URL,
  parseTaskTypeSelection,
  parseTimeLimit,
  formatTimeLimit,
  formatTimeLimitDisplay,
} from '../utils/signatoryEngineApi';

testModuleConfig(SIGNATORY_ENGINE_CONFIG);

testCrudApi(signatoryEngineApi, {
  basePath: SIGNATORY_ENGINE_BASE_PATH,
  utilsBasePath: SIGNATORY_ENGINE_UTILS_URL,
  client: erpHttp,
  updateMethod: 'patch',
  methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
});

describe('ERP Signatory Engine — Domain & API Contracts', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('marks module config as ERP (isHrm === false)', () => {
    expect(SIGNATORY_ENGINE_CONFIG.isHrm).toBe(false);
    expect(SIGNATORY_ENGINE_CONFIG.filterKeys).toEqual(['erp_signatory_content_type']);
  });

  it('sets sibling _scopeKey on getUtils pointing to signatory-utils/engine/', () => {
    expect(signatoryEngineApi.getUtils._scopeKey).toContain(SIGNATORY_ENGINE_UTILS_URL);
  });

  it('parses ERP ContentType and folded HRM workflow dropdown selections', () => {
    expect(parseTaskTypeSelection('ct:42')).toEqual({
      task_content_type: 42,
      task_type: undefined,
    });
    expect(parseTaskTypeSelection('tt:109:hrm-uuid-001')).toEqual({
      task_content_type: 109,
      task_type: 'hrm-uuid-001',
    });
    expect(parseTaskTypeSelection('42')).toEqual({
      task_content_type: 42,
      task_type: undefined,
    });
    expect(parseTaskTypeSelection('')).toEqual({
      task_content_type: undefined,
      task_type: undefined,
    });
  });

  it('unpacks composite task_content_type filter on list GET requests', async () => {
    const spy = vi.spyOn(erpHttp, 'get').mockResolvedValue({ results: [], count: 0 });

    await signatoryEngineApi.get({
      company_id: 'comp-1',
      task_content_type: 'tt:109:leave-workflow-uuid',
    });
    expect(spy).toHaveBeenLastCalledWith(
      `${SIGNATORY_ENGINE_BASE_PATH}/fetch-erp-signatory-engine/`,
      {
        params: expect.objectContaining({
          company_id: 'comp-1',
          task_content_type: 109,
          task_type: 'leave-workflow-uuid',
        }),
      }
    );

    await signatoryEngineApi.get({
      company_id: 'comp-1',
      task_content_type: 'ct:42',
    });
    const lastParams = spy.mock.calls[1][1].params;
    expect(lastParams.task_content_type).toBe(42);
    expect(lastParams.task_type).toBeUndefined();
  });

  it('formats and parses Django DurationField time limits accurately', () => {
    expect(parseTimeLimit('2 04:30:15')).toEqual({
      days: 2,
      hours: 4,
      minutes: 30,
      seconds: 15,
    });
    expect(parseTimeLimit('1 day, 02:00:00')).toEqual({
      days: 1,
      hours: 2,
      minutes: 0,
      seconds: 0,
    });
    expect(parseTimeLimit('06:15:00')).toEqual({
      days: 0,
      hours: 6,
      minutes: 15,
      seconds: 0,
    });
    expect(parseTimeLimit(null)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });

    expect(formatTimeLimit({ days: 2, hours: 4, minutes: 30, seconds: 0 })).toBe('2 04:30:00');
    expect(formatTimeLimit({ days: 0, hours: 6, minutes: 5, seconds: 0 })).toBe('06:05:00');
    expect(formatTimeLimit({ days: 0, hours: 0, minutes: 0, seconds: 0 })).toBeNull();

    expect(formatTimeLimitDisplay('2 04:30:00')).toBe('2d 4h 30m');
    expect(formatTimeLimitDisplay(null)).toBe('No Limit');
  });

  it('builds exact create & update payloads (omitting immutable fields on update)', () => {
    const baseValues = {
      company: 'comp-uuid',
      task_type_selection: 'ct:42',
      name: '  PO Approval  ',
      description: 'Standard PO chain',
      is_active: true,
      allow_project_manager_override: true,
      allow_project_manager_first_signatory: false,
      allow_line_manager_first_signatory: false,
      allow_department_head_first_signatory: false,
      allow_roles_to_override: false,
      allow_project_signatory: true,
      allow_time_limit: true,
      time_limit_days: 1,
      time_limit_hours: 12,
      time_limit_minutes: 0,
      time_limit_seconds: 0,
    };

    const erpCreate = buildEngineCreatePayload(baseValues);
    expect(erpCreate.company).toBe('comp-uuid');
    expect(erpCreate.task_content_type).toBe(42);
    expect('task_type' in erpCreate).toBe(false);
    expect(erpCreate.name).toBe('PO Approval');
    expect(erpCreate.time_limit).toBe('1 12:00:00');

    const hrmCreate = buildEngineCreatePayload({
      ...baseValues,
      task_type_selection: 'tt:109:salary-advance-id',
      allow_time_limit: false,
    });
    expect(hrmCreate.task_content_type).toBe(109);
    expect(hrmCreate.task_type).toBe('salary-advance-id');
    expect(hrmCreate.time_limit).toBeNull();

    const updatePayload = buildEngineUpdatePayload(baseValues);
    expect('company' in updatePayload).toBe(false);
    expect('task_content_type' in updatePayload).toBe(false);
    expect('task_type' in updatePayload).toBe(false);
    expect(updatePayload.name).toBe('PO Approval');
    expect(updatePayload.allow_project_manager_override).toBe(true);
  });

  it('maps detail record back into form values cleanly', () => {
    const mapped = mapEngineRecordToFormValues({
      name: 'Invoice Engine',
      description: 'Notes',
      is_active: false,
      allow_time_limit: true,
      time_limit: '3 08:15:00',
      allow_roles_to_override: true,
    });
    expect(mapped).toMatchObject({
      name: 'Invoice Engine',
      is_active: false,
      allow_roles_to_override: true,
      allow_time_limit: true,
      time_limit_days: 3,
      time_limit_hours: 8,
      time_limit_minutes: 15,
      time_limit_seconds: 0,
    });
  });

  it('parses erp_signatory_content_type dropdown options for both ERP and HRM workflows', () => {
    const config = DROPDOWN_REGISTRY.erp_signatory_content_type;
    const options = parseDropdownOptions(
      {
        content_type: {
          count: 2,
          next: null,
          results: [
            { id: 42, model: 'purchaseorder', label: 'Purchase Order', task_type_id: null },
            { id: 109, model: 'hrmtasksnapshot', label: 'Salary Advance', task_type_id: 'hrm-tt-9' },
          ],
        },
      },
      config
    );
    expect(options).toEqual([
      expect.objectContaining({ value: 'ct:42', label: 'Purchase Order' }),
      expect.objectContaining({ value: 'tt:109:hrm-tt-9', label: 'Salary Advance' }),
    ]);
  });
});

describe('Create Engine Schema', () => {
  testZodSchema(createEngineSchema, {
    validPayload: {
      company: 'comp-uuid-1',
      task_type_selection: 'ct:42',
      name: 'Purchase Order Engine',
      description: 'Approves POs',
      is_active: true,
      allow_project_manager_override: false,
      allow_project_manager_first_signatory: false,
      allow_line_manager_first_signatory: false,
      allow_department_head_first_signatory: false,
      allow_roles_to_override: false,
      allow_project_signatory: false,
      allow_time_limit: true,
      time_limit_days: 0,
      time_limit_hours: 12,
      time_limit_minutes: 0,
      time_limit_seconds: 0,
    },
    invalidCases: [
      {
        description: 'missing company',
        payload: { company: '', task_type_selection: 'ct:42', name: 'Test' },
        expectedPath: 'company',
      },
      {
        description: 'missing task type',
        payload: { company: 'comp-1', task_type_selection: '', name: 'Test' },
        expectedPath: 'task_type_selection',
      },
      {
        description: 'blank engine name',
        payload: { company: 'comp-1', task_type_selection: 'ct:42', name: '   ' },
        expectedPath: 'name',
      },
      {
        description: 'allow_time_limit enabled with zero duration',
        payload: {
          company: 'comp-1',
          task_type_selection: 'ct:42',
          name: 'Test Engine',
          allow_time_limit: true,
          time_limit_days: 0,
          time_limit_hours: 0,
          time_limit_minutes: 0,
          time_limit_seconds: 0,
        },
        expectedPath: 'time_limit_hours',
      },
      {
        description: 'hours out of range (> 23)',
        payload: {
          company: 'comp-1',
          task_type_selection: 'ct:42',
          name: 'Test Engine',
          allow_time_limit: true,
          time_limit_hours: 25,
        },
        expectedPath: 'time_limit_hours',
      },
    ],
  });
});

describe('Edit Engine Schema', () => {
  testZodSchema(editEngineSchema, {
    validPayload: {
      name: 'Updated Engine Name',
      description: '',
      is_active: false,
      allow_time_limit: false,
      time_limit_days: 0,
      time_limit_hours: 0,
      time_limit_minutes: 0,
      time_limit_seconds: 0,
    },
    invalidCases: [
      {
        description: 'empty name on update',
        payload: { name: '' },
        expectedPath: 'name',
      },
      {
        description: 'time limit enabled without duration on update',
        payload: {
          name: 'Updated Engine',
          allow_time_limit: true,
          time_limit_days: 0,
          time_limit_hours: 0,
          time_limit_minutes: 0,
          time_limit_seconds: 0,
        },
        expectedPath: 'time_limit_hours',
      },
    ],
  });
});
