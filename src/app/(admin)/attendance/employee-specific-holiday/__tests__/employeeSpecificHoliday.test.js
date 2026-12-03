import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import { http } from '@/utils/httpClient';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { getDropdownConfig } from '@/core/config/dropdownRegistry';

import { EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG } from '../config/module.config';
import {
  employeeSpecificHolidayDetailConfig,
  EMPLOYEE_SPECIFIC_HOLIDAY_DETAILS_ACTIONS,
} from '../config/detail.config';
import {
  WEEKDAY_CHOICES,
  getDayBadgeVariant,
  createEmployeeSpecificHolidaySchema,
  editEmployeeSpecificHolidaySchema,
  bulkEmployeeSpecificHolidaySchema,
  buildEmployeeSpecificHolidayPayload,
  buildBulkEmployeeSpecificHolidayPayload,
} from '../config/form.config';
import { employeeSpecificHolidayApi } from '../utils/employeeSpecificHolidayApi';
import { useEmployeeSpecificHolidayTableConfig } from '../hooks/useEmployeeSpecificHolidayTableConfig';
import CreateEmployeeSpecificHolidayModal from '../modals/CreateEmployeeSpecificHolidayModal';
import EditEmployeeSpecificHolidayModal from '../modals/EditEmployeeSpecificHolidayModal';
import ViewEmployeeSpecificHolidayModal from '../modals/ViewEmployeeSpecificHolidayModal';
import BulkUpdateEmployeeSpecificHolidayModal from '../modals/BulkUpdateEmployeeSpecificHolidayModal';
import EmployeeSpecificHolidayTab from '../EmployeeSpecificHolidayTab';

describe('Employee Specific Holiday Module Contracts (Archetype A Tab)', () => {
  // 1. Validate Module Config
  testModuleConfig(EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG);

  it('registers employee-specific-holiday metadata, cascading filters, and drawer flag cleanly', () => {
    expect(EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG.featureName).toBe('employee-specific-holiday');
    expect(EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG.apiBasePath).toBe(
      '/api/service_attendance/employee-specific-holiday'
    );
    expect(EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG.filterKeys).toEqual([
      'location',
      'department',
      'designation_id',
      'employee',
    ]);
    expect(EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG.alwaysDrawer).toBe(true);
    expect(EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG.guideId).toBe('holiday.employee');
    expect(EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG.guideFilterAliases).toEqual({
      company: 'holiday.employee.filter.company',
    });
    expect(EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG.hasDetailsPage).toBe(false);
    expect(EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG.isNavigation).toBe(false);
  });

  // 2. Validate Standard CRUD API Contract
  testCrudApi(employeeSpecificHolidayApi, {
    basePath: EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG.apiBasePath,
    methods: ['get', 'create', 'update'],
  });

  describe('Employee Specific Holiday Domain API Endpoints', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it('calls /utils/ with normalized cascading dependency params', async () => {
      const spy = vi.spyOn(http, 'get').mockResolvedValueOnce({ designations: [] });
      await employeeSpecificHolidayApi.getUtils({
        companyId: 2,
        locationId: 5,
        departmentId: 9,
        designation: 'true',
      });
      expect(spy).toHaveBeenCalledWith(
        '/api/service_attendance/employee-specific-holiday/utils/',
        { params: { company_id: 2, location_id: 5, department_id: 9, designation: 'true' } }
      );
    });

    it('calls custom backend list, delete, bulk-update, and history endpoints', async () => {
      const getSpy = vi.spyOn(http, 'get').mockResolvedValueOnce({ results: [], count: 0 });
      await employeeSpecificHolidayApi.get({
        companyId: 2,
        designation_id: 4,
        employee_id: 'EMP-10',
        page: 1,
        pageSize: 20,
      });
      expect(getSpy).toHaveBeenCalledWith(
        '/api/service_attendance/employee-specific-holiday/fetch-employee-specific-holidays/',
        {
          params: {
            company_id: 2,
            designation_id: 4,
            employee_id: 'EMP-10',
            page: 1,
            page_size: 20,
          },
        }
      );

      const delSpy = vi.spyOn(http, 'delete').mockResolvedValueOnce(null);
      await employeeSpecificHolidayApi.delete(15);
      expect(delSpy).toHaveBeenCalledWith(
        '/api/service_attendance/employee-specific-holiday/15/delete-employee-specific-holidays/'
      );

      const postSpy = vi.spyOn(http, 'post').mockResolvedValueOnce({ successful: 2, failed: 0 });
      const bulkPayload = { employees: [{ employee: 'E1', holiday_days: ['sunday'] }] };
      await employeeSpecificHolidayApi.bulkUpdate(bulkPayload);
      expect(postSpy).toHaveBeenCalledWith(
        '/api/service_attendance/employee-specific-holiday/bulk-update/',
        bulkPayload
      );

      getSpy.mockResolvedValue([]);
      await employeeSpecificHolidayApi.getHistory(15);
      expect(getSpy).toHaveBeenCalledWith(
        '/api/service_attendance/employee-specific-holiday/15/history/'
      );
      await employeeSpecificHolidayApi.getModelHistory();
      expect(getSpy).toHaveBeenCalledWith(
        '/api/service_attendance/employee-specific-holiday/model-history/',
        { params: {} }
      );
    });

    it('throws when create/update returns an inline body error field', async () => {
      vi.spyOn(http, 'post').mockResolvedValueOnce({ error: 'Employee already exists' });
      await expect(
        employeeSpecificHolidayApi.create({ employee: 'E1', holiday_days: ['friday'] })
      ).rejects.toThrow('Employee already exists');
    });
  });

  // 3. Validate Zod Schemas & Payload Builders
  testZodSchema(createEmployeeSpecificHolidaySchema, {
    validPayload: {
      company: '1',
      employee: 'EMP-101',
      holiday_days: ['sunday'],
    },
    invalidCases: [
      {
        description: 'missing employee',
        payload: {
          employee: '',
          holiday_days: ['sunday'],
        },
        expectedPath: 'employee',
      },
      {
        description: 'empty holiday days',
        payload: {
          employee: 'EMP-101',
          holiday_days: [],
        },
        expectedPath: 'holiday_days',
      },
    ],
  });

  it('validates edit and bulk schemas and builds exact backend payloads', () => {
    expect(WEEKDAY_CHOICES).toHaveLength(7);
    expect(getDayBadgeVariant('friday')).toBe('danger');
    expect(getDayBadgeVariant('unknown')).toBe('secondary');

    const editParsed = editEmployeeSpecificHolidaySchema.parse({
      employee: 'EMP-101',
      holiday_days: ['friday', 'saturday'],
    });
    expect(buildEmployeeSpecificHolidayPayload(editParsed)).toEqual({
      employee: 'EMP-101',
      holiday_days: ['friday', 'saturday'],
    });

    expect(
      bulkEmployeeSpecificHolidaySchema.safeParse({
        employees: [],
        holiday_days: ['sunday'],
      }).success
    ).toBe(false);

    const bulkParsed = bulkEmployeeSpecificHolidaySchema.parse({
      company: '1',
      employees: ['EMP-1', 'EMP-2'],
      holiday_days: ['sunday'],
    });
    expect(buildBulkEmployeeSpecificHolidayPayload(bulkParsed)).toEqual({
      employees: [
        { employee: 'EMP-1', holiday_days: ['sunday'] },
        { employee: 'EMP-2', holiday_days: ['sunday'] },
      ],
    });
  });

  // 4. Detail Config SSOT & Table Hook Contract
  it('shares detailsActions SSOT with module config', () => {
    expect(EMPLOYEE_SPECIFIC_HOLIDAY_DETAILS_ACTIONS).toBe(
      EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG.detailsActions
    );
    expect(employeeSpecificHolidayDetailConfig.actions).toBe(
      EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG.detailsActions
    );
  });

  it('returns only { columns } from useEmployeeSpecificHolidayTableConfig (Actions Inheritance Protocol)', () => {
    let result;
    function Harness() {
      result = useEmployeeSpecificHolidayTableConfig();
      return null;
    }
    renderToStaticMarkup(<Harness />);

    expect(Object.keys(result)).toEqual(['columns']);
    expect(result.columns.map((c) => c.key)).toEqual([
      'employee',
      'location',
      'department',
      'designation',
      'holiday_days',
    ]);

    const empCol = result.columns.find((c) => c.key === 'employee');
    const empHtml = renderToStaticMarkup(
      empCol.render(null, { employee: 'TCL1001', employee_details: { employee_name: 'Jane Doe' } })
    );
    expect(empHtml).toContain('text-body');
    expect(empHtml).not.toContain('text-dark');
  });

  it('wires designation_id into DROPDOWN_REGISTRY.employee.optionalDependencies for cascading filters', () => {
    const employeeDropdown = getDropdownConfig('employee');
    expect(employeeDropdown.optionalDependencies).toMatchObject({
      locationId: 'location_id',
      departmentId: 'department_id',
      designationId: 'designation_id',
    });
  });

  // 5. Component Exports Contract
  it('exports valid React tab and modal components', () => {
    expect(typeof EmployeeSpecificHolidayTab).toBe('function');
    expect(typeof CreateEmployeeSpecificHolidayModal).toBe('function');
    expect(typeof EditEmployeeSpecificHolidayModal).toBe('function');
    expect(typeof ViewEmployeeSpecificHolidayModal).toBe('function');
    expect(typeof BulkUpdateEmployeeSpecificHolidayModal).toBe('function');
  });
});
