import { describe, it, expect, vi, afterEach } from 'vitest';
import { DROPDOWN_REGISTRY, FEATURE_KEYS, erpHttp, isErpPath } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { COMPARATIVE_STATEMENT_CONFIG } from '../config/module.config';
import {
  COMPARATIVE_STATEMENT_DETAIL_CONFIG,
  getCsPoList,
} from '../config/detail.config';
import {
  AWARD_ALL_SCHEMA,
  CREATE_CS_SCHEMA,
  toAwardAllPayload,
  toCreateCsPayload,
} from '../config/form.config';
import {
  COMPARATIVE_STATEMENT_BASE_PATH,
  COMPARATIVE_STATEMENT_EXPORT_PATH,
  COMPARATIVE_STATEMENT_UTILS_PATH,
  comparativeStatementApi,
  fetchCsQuotationsForRfq,
  normalizeCsDetail,
} from '../utils/comparativeStatementApi';

describe('Comparative Statement (CS) Module (PR 4A)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  testModuleConfig(COMPARATIVE_STATEMENT_CONFIG);

  testCrudApi(comparativeStatementApi, {
    basePath: COMPARATIVE_STATEMENT_BASE_PATH,
    utilsBasePath: COMPARATIVE_STATEMENT_UTILS_PATH,
    client: erpHttp,
    methods: ['get', 'getById', 'create', 'getUtils'],
  });

  testZodSchema(CREATE_CS_SCHEMA, {
    validPayload: {
      rfq_id: 'rfq-1',
      compared_quotation_ids: ['sq-1', 'sq-2'],
      recommendation_notes: 'Lowest compliant bid',
    },
    invalidCases: [
      {
        description: 'missing rfq_id',
        payload: {
          rfq_id: '',
          compared_quotation_ids: ['sq-1'],
        },
        expectedPath: 'rfq_id',
      },
      {
        description: 'no compared quotations selected',
        payload: {
          rfq_id: 'rfq-1',
          compared_quotation_ids: [],
        },
        expectedPath: 'compared_quotation_ids',
      },
    ],
  });

  testZodSchema(AWARD_ALL_SCHEMA, {
    validPayload: {
      supplier_quotation_id: 'sq-1',
      award_notes: 'Best overall lead time and price',
    },
    invalidCases: [
      {
        description: 'missing supplier_quotation_id',
        payload: { supplier_quotation_id: '' },
        expectedPath: 'supplier_quotation_id',
      },
    ],
  });

  it('normalizes detail status flags, preserves comparision backend spellings, awards, re-draft, cancel, history, and PDF export', async () => {
    expect(isErpPath(COMPARATIVE_STATEMENT_BASE_PATH)).toBe(true);
    expect(COMPARATIVE_STATEMENT_CONFIG.featureKey).toBe(
      FEATURE_KEYS.COMPARATIVE_STATEMENT
    );
    expect(COMPARATIVE_STATEMENT_CONFIG.isHrm).toBe(false);
    expect(COMPARATIVE_STATEMENT_DETAIL_CONFIG.guideId).toBe(
      'comparative-statement/detail'
    );
    expect(COMPARATIVE_STATEMENT_UTILS_PATH).toContain('comparision-cs');
    expect(DROPDOWN_REGISTRY.erp_proc_cs_status).toBeDefined();
    expect(DROPDOWN_REGISTRY.erp_proc_cs_rfq).toBeDefined();
    expect(DROPDOWN_REGISTRY.erp_proc_cs_sq).toBeDefined();

    const draftDetail = normalizeCsDetail({
      data: { id: 'cs-1', comparison_status: 'DRAFT' },
    });
    expect(draftDetail.status).toBe('DRAFT');
    expect(draftDetail.can_submit).toBe(true);
    expect(draftDetail.can_cancel).toBe(true);
    expect(draftDetail.can_re_draft).toBe(false);

    const rejectedDetail = normalizeCsDetail({
      data: { id: 'cs-2', comparison_status: 'REJECTED' },
    });
    expect(rejectedDetail.status).toBe('REJECTED');
    expect(rejectedDetail.can_re_draft).toBe(true);
    expect(rejectedDetail.can_cancel).toBe(false);

    expect(
      getCsPoList({ po: { id: 'po-1' }, purchase_order_no: 'PO-001' })
    ).toEqual([{ po: 'po-1', po_no: 'PO-001' }]);

    expect(
      toCreateCsPayload({
        rfq_id: 'rfq-1',
        compared_quotation_ids: [10, '20'],
        recommendation_notes: 'OK',
      })
    ).toEqual({
      rfq_id: 'rfq-1',
      compared_quotation_ids: ['10', '20'],
      recommendation_notes: 'OK',
    });

    expect(
      toAwardAllPayload({ supplier_quotation_id: 'sq-9', award_notes: 'Winner' })
    ).toEqual({
      supplier_quotation_id: 'sq-9',
      award_notes: 'Winner',
    });

    const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue({});
    const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({});
    const blobSpy = vi.spyOn(erpHttp, 'blob').mockResolvedValue(new Blob());

    await comparativeStatementApi.awardAllToSupplier('cs-1', {
      supplier_quotation_id: 'sq-1',
    });
    expect(postSpy).toHaveBeenCalledWith(
      `${COMPARATIVE_STATEMENT_BASE_PATH}/cs-1/award-all-to-supplier/`,
      { supplier_quotation_id: 'sq-1' }
    );

    await comparativeStatementApi.awardLine('cs-1', {
      rfq_line_item_id: 'rli-1',
      supplier_quotation_line_id: 'sql-1',
    });
    expect(postSpy).toHaveBeenCalledWith(
      `${COMPARATIVE_STATEMENT_BASE_PATH}/cs-1/award-line/`,
      { rfq_line_item_id: 'rli-1', supplier_quotation_line_id: 'sql-1' }
    );

    await comparativeStatementApi.submit('cs-1');
    expect(postSpy).toHaveBeenCalledWith(
      `${COMPARATIVE_STATEMENT_BASE_PATH}/cs-1/submit/`
    );

    await comparativeStatementApi.reDraft('cs-1');
    expect(postSpy).toHaveBeenCalledWith(
      `${COMPARATIVE_STATEMENT_BASE_PATH}/cs-1/re-draft/`
    );

    await comparativeStatementApi.cancel('cs-1');
    expect(postSpy).toHaveBeenCalledWith(
      `${COMPARATIVE_STATEMENT_BASE_PATH}/cs-1/cancel/`
    );

    await comparativeStatementApi.getHistory('cs-1');
    expect(getSpy).toHaveBeenCalledWith(
      `${COMPARATIVE_STATEMENT_BASE_PATH}/cs-1/get-comparision-history/`
    );

    await comparativeStatementApi.getModelHistory();
    expect(getSpy).toHaveBeenCalledWith(
      `${COMPARATIVE_STATEMENT_BASE_PATH}/get-comparision-model-history/`
    );

    await comparativeStatementApi.exportPdf('cs-1');
    expect(blobSpy).toHaveBeenCalledWith(COMPARATIVE_STATEMENT_EXPORT_PATH, {
      params: { comparison_id: 'cs-1' },
    });

    getSpy
      .mockResolvedValueOnce({
        supplier_quotations: {
          results: [{ id: 'q1', quotation_no: 'SQ-1', supplier_name: 'S1' }],
          next: 'p=2',
        },
      })
      .mockResolvedValueOnce({
        supplier_quotations: {
          results: [{ id: 'q2', quotation_no: 'SQ-2', supplier_name: 'S2' }],
          next: null,
        },
      });
    const rfqQuotes = await fetchCsQuotationsForRfq('c-1', 'rfq-1');
    expect(rfqQuotes).toHaveLength(2);
  });
});
