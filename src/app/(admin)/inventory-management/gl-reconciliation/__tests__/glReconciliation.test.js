import { describe, it, expect, vi, afterEach } from 'vitest';
import { erpHttp, isErpPath, DROPDOWN_REGISTRY, FEATURE_KEYS } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { GL_RECONCILIATION_CONFIG } from '../config/module.config';
import {
  GL_RECONCILIATION_CREATE_SCHEMA,
  GL_RECON_ROUTE_LINE_SCHEMA,
  GL_RECON_REASON_SCHEMA,
  GL_RECON_OVERRIDE_SCHEMA,
} from '../config/form.config';
import {
  glReconciliationApi,
  GL_RECONCILIATION_BASE_PATH,
  GL_RECONCILIATION_UTILS_URL,
  GL_CONTROL_ACCOUNT_BASE_PATH,
} from '../utils/glReconciliationApi';

describe('Inventory GL Reconciliation Module (PR 3C)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(GL_RECONCILIATION_CONFIG);

  testCrudApi(glReconciliationApi, {
    basePath: GL_RECONCILIATION_BASE_PATH,
    utilsBasePath: GL_RECONCILIATION_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'getUtils'],
  });

  testZodSchema(GL_RECONCILIATION_CREATE_SCHEMA, {
    validPayload: {
      company_id: '1',
      period_id: '2026-11',
      as_of_date: '2026-11-30',
      remarks: 'Month-end close',
    },
    invalidCases: [
      {
        description: 'missing company_id',
        payload: { company_id: '', period_id: '2026-11', as_of_date: '2026-11-30' },
        expectedPath: 'company_id',
      },
      {
        description: 'missing period_id',
        payload: { company_id: '1', period_id: '', as_of_date: '2026-11-30' },
        expectedPath: 'period_id',
      },
    ],
  });

  testZodSchema(GL_RECON_ROUTE_LINE_SCHEMA, {
    validPayload: {
      line_id: '55',
      document_type: 'STOCK_ADJUSTMENT',
      warehouse_id: '3',
      cost_center_id: '2',
      notes: 'Fix subledger drift',
    },
    invalidCases: [
      {
        description: 'missing line_id',
        payload: { line_id: '', document_type: 'JOURNAL_ENTRY' },
        expectedPath: 'line_id',
      },
      {
        description: 'STOCK_ADJUSTMENT without warehouse_id',
        payload: { line_id: '55', document_type: 'STOCK_ADJUSTMENT', warehouse_id: '' },
        expectedPath: 'warehouse_id',
      },
    ],
  });

  testZodSchema(GL_RECON_REASON_SCHEMA, {
    validPayload: { reason: 'Recheck cutoff vouchers' },
    invalidCases: [
      {
        description: 'blank reason',
        payload: { reason: '' },
        expectedPath: 'reason',
      },
    ],
  });

  testZodSchema(GL_RECON_OVERRIDE_SCHEMA, {
    validPayload: { override_reason: 'Immaterial rounding variance approved by CFO' },
    invalidCases: [
      {
        description: 'blank override_reason',
        payload: { override_reason: '   ' },
        expectedPath: 'override_reason',
      },
    ],
  });

  it('allows routing to JOURNAL_ENTRY or EXISTING_VOUCHER without warehouse_id', () => {
    expect(
      GL_RECON_ROUTE_LINE_SCHEMA.safeParse({
        line_id: '55',
        document_type: 'EXISTING_VOUCHER',
        warehouse_id: '',
      }).success
    ).toBe(true);
  });

  it('calls preview, workflow, route-line, and control account registry endpoints over erpHttp', async () => {
    expect(isErpPath(GL_RECONCILIATION_BASE_PATH)).toBe(true);
    expect(isErpPath(GL_CONTROL_ACCOUNT_BASE_PATH)).toBe(true);
    expect(GL_RECONCILIATION_CONFIG.featureKey).toBe(FEATURE_KEYS.INVENTORY_GL_RECONCILIATION);

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});
    const patchSpy = vi.spyOn(erpHttp, 'patch').mockResolvedValue({});

    await glReconciliationApi.preview(1, { asOf: '2026-11-30', warehouse: '4' });
    expect(getSpy).toHaveBeenCalledWith(`${GL_RECONCILIATION_BASE_PATH}/preview/`, {
      params: { company_id: 1, as_of: '2026-11-30', warehouse: '4', detailed: true },
    });

    await glReconciliationApi.run(7);
    await glReconciliationApi.submit(7);
    await glReconciliationApi.approve(7);
    await glReconciliationApi.reject(7, 'Needs voucher posting');
    await glReconciliationApi.reopen(7, 'Late invoice');
    await glReconciliationApi.setOverride(7, 'Accepted rounding');
    await glReconciliationApi.routeLine(7, {
      line_id: '55',
      document_type: 'STOCK_ADJUSTMENT',
      warehouse_id: '3',
    });

    expect(postSpy).toHaveBeenCalledWith(`${GL_RECONCILIATION_BASE_PATH}/7/run/`, {});
    expect(postSpy).toHaveBeenCalledWith(`${GL_RECONCILIATION_BASE_PATH}/7/submit/`, {});
    expect(postSpy).toHaveBeenCalledWith(`${GL_RECONCILIATION_BASE_PATH}/7/approve/`, {});
    expect(postSpy).toHaveBeenCalledWith(`${GL_RECONCILIATION_BASE_PATH}/7/reject/`, {
      reason: 'Needs voucher posting',
    });
    expect(postSpy).toHaveBeenCalledWith(`${GL_RECONCILIATION_BASE_PATH}/7/reopen/`, {
      reason: 'Late invoice',
    });
    expect(postSpy).toHaveBeenCalledWith(`${GL_RECONCILIATION_BASE_PATH}/7/override/`, {
      override_reason: 'Accepted rounding',
    });
    expect(postSpy).toHaveBeenCalledWith(`${GL_RECONCILIATION_BASE_PATH}/7/route-line/`, {
      line_id: '55',
      document_type: 'STOCK_ADJUSTMENT',
      warehouse_id: '3',
    });

    await glReconciliationApi.listControlAccounts(1, true);
    await glReconciliationApi.listUnregisteredAccounts(1);
    await glReconciliationApi.seedControlAccounts(1, false);
    await glReconciliationApi.createControlAccount({ company: 1, account: 90 });
    await glReconciliationApi.updateControlAccount(12, { is_active: false });

    expect(getSpy).toHaveBeenCalledWith(`${GL_CONTROL_ACCOUNT_BASE_PATH}/fetch/`, {
      params: { company_id: 1, is_active: true },
    });
    expect(getSpy).toHaveBeenCalledWith(`${GL_CONTROL_ACCOUNT_BASE_PATH}/unregistered/`, {
      params: { company_id: 1 },
    });
    expect(postSpy).toHaveBeenCalledWith(`${GL_CONTROL_ACCOUNT_BASE_PATH}/seed/`, {
      company_id: 1,
      dry_run: false,
    });
    expect(postSpy).toHaveBeenCalledWith(`${GL_CONTROL_ACCOUNT_BASE_PATH}/create/`, {
      company: 1,
      account: 90,
    });
    expect(patchSpy).toHaveBeenCalledWith(`${GL_CONTROL_ACCOUNT_BASE_PATH}/12/update/`, {
      is_active: false,
    });
  });

  it('verifies GL Reconciliation dropdown registry entries', () => {
    expect(DROPDOWN_REGISTRY.erp_inv_gl_status).toMatchObject({
      isStatic: true,
      responseKey: 'statuses',
      queryParamKey: 'status',
    });
    expect(DROPDOWN_REGISTRY.erp_inv_gl_period).toMatchObject({
      apiKey: 'periods',
      searchParam: 'periods_search',
      pageParam: 'periods_page',
    });
    expect(DROPDOWN_REGISTRY.erp_inv_gl_cost_center).toMatchObject({
      apiKey: 'cost_centers',
      searchParam: 'cost_center_search',
      pageParam: 'cost_centers_page',
    });
  });
});
