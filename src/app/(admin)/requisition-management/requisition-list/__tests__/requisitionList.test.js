import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  erpHttp,
  DROPDOWN_REGISTRY,
  parseDropdownOptions,
  normalizePaginatedResponse,
} from '@/core';
import { testModuleConfig, testCrudApi, testZodSchema } from '@/__tests__/testKit';
import { REQUISITION_LIST_CONFIG } from '../config/module.config';
import {
  createRequisitionSchema,
  editRequisitionSchema,
  buildCreateRequisitionPayload,
  buildUpdateRequisitionPayload,
} from '../config/form.config';
import {
  requisitionApi,
  REQUISITION_BASE_PATH,
  REQUISITION_UTILS_URL,
  unwrapMetadataPage,
} from '../utils/requisitionApi';

testModuleConfig(REQUISITION_LIST_CONFIG);

testCrudApi(requisitionApi, {
  basePath: REQUISITION_BASE_PATH,
  utilsBasePath: REQUISITION_UTILS_URL,
  client: erpHttp,
  updateMethod: 'patch',
  methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
});

describe('Requisition List — MetadataBuilder & Pagination Contracts', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('marks module as ERP (isHrm === false) with expected filters', () => {
    expect(REQUISITION_LIST_CONFIG.isHrm).toBe(false);
    expect(REQUISITION_LIST_CONFIG.filterKeys).toEqual([
      'erp_requisition_project',
      'erp_requisition_status',
      'erp_requisition_priority',
      'erp_requisition_creator',
      'date_from',
      'date_to',
    ]);
  });

  it('unwraps MetadataBuilder paginated blocks and raw arrays safely', () => {
    expect(
      unwrapMetadataPage({
        count: 2,
        next: null,
        results: [{ project_code: 'P1', project_name: 'Tower One' }],
      })
    ).toEqual([{ project_code: 'P1', project_name: 'Tower One' }]);
    expect(unwrapMetadataPage([{ id: 1 }])).toEqual([{ id: 1 }]);
    expect(unwrapMetadataPage(null)).toEqual([]);
  });

  it('normalizes nested ERP CustomPageNumberPagination envelopes cleanly', () => {
    const normalized = normalizePaginatedResponse({
      pagination: {
        current_page: 2,
        total_pages: 5,
        page_size: 20,
        total_count: 95,
        has_next: true,
        has_previous: true,
        next_page: 3,
        previous_page: 1,
      },
      results: [{ id: 'req-1', requisition_no: 'REQ-001' }],
      statistics: { total_count: 95 },
    });
    expect(normalized.results).toHaveLength(1);
    expect(normalized).toMatchObject({
      count: 95,
      currentPage: 2,
      totalPages: 5,
      pageSize: 20,
      next: 3,
      previous: 1,
    });
  });

  it('parses requisition dropdown registry definitions cleanly', () => {
    const projectOpts = parseDropdownOptions(
      {
        projects: {
          count: 1,
          next: null,
          results: [{ project_id: 7, project_code: 'PRJ-01', project_name: 'Tower One' }],
        },
      },
      DROPDOWN_REGISTRY.erp_requisition_project
    );
    expect(projectOpts).toEqual([
      expect.objectContaining({ value: 'PRJ-01', label: 'Tower One' }),
    ]);

    const creatorOpts = parseDropdownOptions(
      {
        employees: {
          count: 1,
          next: null,
          results: [{ employee_id: 'EMP-01', employee_full_name: 'Jane Doe' }],
        },
      },
      DROPDOWN_REGISTRY.erp_requisition_creator
    );
    expect(creatorOpts).toEqual([
      expect.objectContaining({ value: 'EMP-01', label: 'Jane Doe (EMP-01)' }),
    ]);

    const statusOpts = parseDropdownOptions(
      { requisition_status: { DRAFT: 'Draft', APPROVED: 'Approved' } },
      DROPDOWN_REGISTRY.erp_requisition_status
    );
    expect(statusOpts).toEqual([
      expect.objectContaining({ value: 'DRAFT', label: 'Draft' }),
      expect.objectContaining({ value: 'APPROVED', label: 'Approved' }),
    ]);
  });

  it('calls submit, reopen, and searchEmployees via erpHttp', async () => {
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ ok: true });
    await requisitionApi.submit('req-1');
    expect(postSpy).toHaveBeenCalledWith(`${REQUISITION_BASE_PATH}/req-1/submit-requisition/`);

    await requisitionApi.reopen('req-1');
    expect(postSpy).toHaveBeenCalledWith(`${REQUISITION_BASE_PATH}/req-1/reopen-requisition/`);

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce([]);
    await requisitionApi.searchEmployees('comp-1', 'ali');
    expect(getSpy).toHaveBeenCalledWith(
      '/api/requisition-management/requisition-management-utils/employees/',
      { params: { company_id: 'comp-1', search: 'ali' } }
    );
  });

  it('builds clean create and update payloads', () => {
    const created = buildCreateRequisitionPayload({
      company: 'comp-1',
      project: 'PRJ-01',
      cost_center: 'cc-1',
      from_store: '',
      to_store: 'wh-2',
      priority: 'HIGH',
      requested_by: 'EMP-01',
      required_by_date: '2026-12-20',
      expected_delivery_date: '',
      description: 'Cement batch',
    });
    expect(created).toEqual({
      project: 'PRJ-01',
      cost_center: 'cc-1',
      from_store: null,
      to_store: 'wh-2',
      priority: 'HIGH',
      requested_by: 'EMP-01',
      required_by_date: '2026-12-20',
      expected_delivery_date: null,
      description: 'Cement batch',
    });
    expect('company' in created).toBe(false);

    const updated = buildUpdateRequisitionPayload({
      priority: 'URGENT',
      cost_center: 'cc-2',
      from_store: 'wh-1',
      to_store: 'wh-2',
      required_by_date: '',
      expected_delivery_date: '2026-12-25',
      description: 'Updated',
      remarks: 'Rush',
    });
    expect(updated).toEqual({
      priority: 'URGENT',
      cost_center: 'cc-2',
      from_store: 'wh-1',
      to_store: 'wh-2',
      required_by_date: null,
      expected_delivery_date: '2026-12-25',
      description: 'Updated',
      remarks: 'Rush',
    });
  });
});

describe('Create Requisition Schema', () => {
  testZodSchema(createRequisitionSchema, {
    validPayload: {
      company: 'comp-1',
      project: 'PRJ-01',
      cost_center: 'cc-1',
      from_store: '',
      to_store: 'wh-2',
      priority: 'MEDIUM',
      requested_by: 'EMP-01',
      required_by_date: '2026-12-20',
      expected_delivery_date: '2026-12-22',
      description: 'Steel rods',
    },
    invalidCases: [
      {
        description: 'missing project',
        payload: {
          company: 'comp-1',
          project: '',
          cost_center: 'cc-1',
          to_store: 'wh-2',
          priority: 'MEDIUM',
          requested_by: 'EMP-01',
        },
        expectedPath: 'project',
      },
      {
        description: 'missing cost center',
        payload: {
          company: 'comp-1',
          project: 'PRJ-01',
          cost_center: '',
          to_store: 'wh-2',
          priority: 'MEDIUM',
          requested_by: 'EMP-01',
        },
        expectedPath: 'cost_center',
      },
      {
        description: 'missing to_store',
        payload: {
          company: 'comp-1',
          project: 'PRJ-01',
          cost_center: 'cc-1',
          to_store: '',
          priority: 'MEDIUM',
          requested_by: 'EMP-01',
        },
        expectedPath: 'to_store',
      },
      {
        description: 'missing requested_by',
        payload: {
          company: 'comp-1',
          project: 'PRJ-01',
          cost_center: 'cc-1',
          to_store: 'wh-2',
          priority: 'MEDIUM',
          requested_by: '',
        },
        expectedPath: 'requested_by',
      },
    ],
  });
});

describe('Edit Requisition Schema', () => {
  testZodSchema(editRequisitionSchema, {
    validPayload: {
      priority: 'HIGH',
      cost_center: 'cc-1',
      from_store: '',
      to_store: 'wh-2',
      required_by_date: '',
      expected_delivery_date: '',
      description: 'Updated',
      remarks: 'Note',
    },
    invalidCases: [
      {
        description: 'missing cost center on update',
        payload: { priority: 'HIGH', cost_center: '', to_store: 'wh-2' },
        expectedPath: 'cost_center',
      },
      {
        description: 'missing to_store on update',
        payload: { priority: 'HIGH', cost_center: 'cc-1', to_store: '' },
        expectedPath: 'to_store',
      },
    ],
  });
});
