import { describe, it, expect, vi, afterEach } from 'vitest';
vi.mock('@/utils/openPdfPreview', () => ({ openPdfPreview: vi.fn() }));
import { openPdfPreview } from '@/utils/openPdfPreview';
import { erpHttp, getDropdownConfig, isErpPath } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { BUDGET_MANAGEMENT_CONFIG } from '../config/module.config';
import {
  budgetCreateSchema,
  budgetEditSchema,
  normalizeBudgetPayload,
} from '../config/form.config';
import {
  budgetApi,
  boqBudgetingApi,
  BUDGET_BASE_PATH,
  BUDGET_UTILS_URL,
  BUDGET_VERSION_PDF_PATH,
} from '../utils/budgetApi';

describe('Budget Management Module (PR 2D)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(BUDGET_MANAGEMENT_CONFIG);

  testCrudApi(budgetApi, {
    basePath: BUDGET_BASE_PATH,
    utilsBasePath: BUDGET_UTILS_URL,
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  const validBudgetCreate = {
    project: 'PRJ-001',
    boq_header: '10',
    boq_header_line: '55',
    title: 'Foundation Phase Budget',
    vat: '15',
  };

  testZodSchema(budgetCreateSchema, {
    validPayload: validBudgetCreate,
    invalidCases: [
      {
        description: 'missing project',
        payload: { ...validBudgetCreate, project: '' },
        expectedPath: 'project',
      },
      {
        description: 'missing boq_header',
        payload: { ...validBudgetCreate, boq_header: '' },
        expectedPath: 'boq_header',
      },
      {
        description: 'missing boq_header_line',
        payload: { ...validBudgetCreate, boq_header_line: '' },
        expectedPath: 'boq_header_line',
      },
      {
        description: 'blank title',
        payload: { ...validBudgetCreate, title: '  ' },
        expectedPath: 'title',
      },
      {
        description: 'negative VAT',
        payload: { ...validBudgetCreate, vat: -1 },
        expectedPath: 'vat',
      },
      {
        description: 'VAT over 100',
        payload: { ...validBudgetCreate, vat: 105 },
        expectedPath: 'vat',
      },
    ],
  });

  const validBudgetEdit = {
    title: 'Revised Phase 1 Budget',
    vat: 7.5,
  };

  testZodSchema(budgetEditSchema, {
    validPayload: validBudgetEdit,
    invalidCases: [
      {
        description: 'empty title',
        payload: { ...validBudgetEdit, title: '' },
        expectedPath: 'title',
      },
      {
        description: 'VAT > 100',
        payload: { ...validBudgetEdit, vat: 150 },
        expectedPath: 'vat',
      },
    ],
  });

  it('configures ERP flags, Budget signatory modelName, idParam, and MetadataBuilder dropdowns', () => {
    expect(BUDGET_MANAGEMENT_CONFIG.isHrm).toBe(false);
    expect(BUDGET_MANAGEMENT_CONFIG.modelName).toBe('Budget');
    expect(BUDGET_MANAGEMENT_CONFIG.idParam).toBe('budgetHeaderId');
    expect(boqBudgetingApi).toBe(budgetApi);
    expect(isErpPath(BUDGET_BASE_PATH)).toBe(true);

    const statusCfg = getDropdownConfig('erp_budget_status');
    expect(statusCfg?.isStatic).toBe(true);
    expect(statusCfg?.responseKey).toBe('status');

    const boqHdrCfg = getDropdownConfig('erp_budget_boq_header');
    expect(boqHdrCfg?.apiKey).toBe('boq_headers');
    expect(boqHdrCfg?.requiredDependencies).toEqual(['project_code']);

    const boqItemCfg = getDropdownConfig('erp_budget_boq_header_item');
    expect(boqItemCfg?.apiKey).toBe('boq_header_items');
    expect(boqItemCfg?.requiredDependencies).toEqual(['boq_header_pk']);
  });

  it('normalizes create and edit payloads with numeric VAT fallback', () => {
    expect(
      normalizeBudgetPayload(
        { boq_header_line: '55', title: '  Budget A  ', vat: '' },
        'create'
      )
    ).toEqual({
      boq_header_line: '55',
      title: 'Budget A',
      vat: 0,
    });

    expect(
      normalizeBudgetPayload({ title: '  Budget B  ', vat: '15.5' }, 'edit')
    ).toEqual({
      title: 'Budget B',
      vat: 15.5,
    });
  });

  it('calls workflow actions (submit, resubmit, revise), analysis, and version breakdown PDF', async () => {
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ ok: true });
    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({ versions: [] });

    await budgetApi.submit(42);
    expect(postSpy).toHaveBeenCalledWith(`${BUDGET_BASE_PATH}/42/submit-for-approval/`);

    await budgetApi.resubmit(42);
    expect(postSpy).toHaveBeenCalledWith(`${BUDGET_BASE_PATH}/42/resubmit-approval/`);

    await budgetApi.revise(42);
    expect(postSpy).toHaveBeenCalledWith(`${BUDGET_BASE_PATH}/42/resubmit-after-approved/`);

    await budgetApi.changeStatus(42, 'draft');
    expect(postSpy).toHaveBeenCalledWith(`${BUDGET_BASE_PATH}/42/change-status/`, {
      status: 'draft',
    });

    await budgetApi.getAnalysis(42, { item_type: 'raw_material', item_name: 'Cement' });
    expect(getSpy).toHaveBeenCalledWith(`${BUDGET_BASE_PATH}/42/analysis/`, {
      item_type: 'raw_material',
      item_name: 'Cement',
    });

    budgetApi.openPdf(42);
    expect(openPdfPreview).toHaveBeenCalledWith({
      path: BUDGET_VERSION_PDF_PATH,
      query: { boq_budgeting_header_id: 42 },
    });
  });
});
