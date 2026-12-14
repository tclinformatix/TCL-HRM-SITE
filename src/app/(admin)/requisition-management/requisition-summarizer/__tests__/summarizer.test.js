import { describe, it, expect, vi, beforeEach } from 'vitest';
import { erpHttp } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit';
import { DAILY_SITE_REQUISITIONS_CONFIG } from '../../daily-site-requisitions/config/module.config';
import {
  REQUISITION_SUMMARIZER_CONFIG,
  TOP_SHEET_CONFIG,
} from '../config/module.config';
import {
  summarizerApi,
  SUMMARY_HEADER_UTILS_URL,
  SUMMARY_LINES_UTILS_URL,
  parseExportPageFit,
} from '../utils/summarizerApi';
import { summarizerHref, SUMMARIZER_PATH } from '../hooks/useSummarizerFilters';
import { createLineItemSchema } from '../modals/CreateLineItemModal';
import RequisitionSummarizerPage from '../page';
import DailySiteRequisitionsPage from '../../daily-site-requisitions/page';

testModuleConfig(DAILY_SITE_REQUISITIONS_CONFIG);
testModuleConfig(REQUISITION_SUMMARIZER_CONFIG);
testModuleConfig(TOP_SHEET_CONFIG);

describe('Daily Site Requisitions & Summarizer — MetadataBuilder Contracts', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('marks all three summarizer features as ERP (isHrm === false)', () => {
    expect(DAILY_SITE_REQUISITIONS_CONFIG.isHrm).toBe(false);
    expect(REQUISITION_SUMMARIZER_CONFIG.isHrm).toBe(false);
    expect(TOP_SHEET_CONFIG.isHrm).toBe(false);
  });

  it('sends ?static=true on getSummaryHeaderUtils()', async () => {
    const spy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({ companies: [] });
    await summarizerApi.getSummaryHeaderUtils({ static: 'true' });
    expect(spy).toHaveBeenCalledWith(SUMMARY_HEADER_UTILS_URL, {
      params: { static: 'true' },
    });
  });

  it('sends explicit MetadataBuilder flags on getLineItemUtils()', async () => {
    const spy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({ projects: { results: [] } });
    await summarizerApi.getLineItemUtils({
      company_id: 'comp-1',
      static: 'true',
      projects: 'true',
    });
    expect(spy).toHaveBeenCalledWith(SUMMARY_LINES_UTILS_URL, {
      params: { company_id: 'comp-1', static: 'true', projects: 'true' },
    });
  });

  it('parses X-Page-Fit header and builds shared summarizer links', () => {
    expect(parseExportPageFit('A4 landscape; font=8.5; scale=0.82')).toEqual({
      page: 'A4 landscape',
      font: 8.5,
      scale: 0.82,
    });
    expect(parseExportPageFit(null)).toBeNull();

    expect(
      summarizerHref(SUMMARIZER_PATH, { companyId: 'comp-1', date: '2026-12-06' })
    ).toBe('/requisition-management/requisition-summarizer?company=comp-1&date=2026-12-06');
  });

  it('routes summarize and bulkDeleteLineItems through erpHttp.post', async () => {
    const spy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ ok: true });
    await summarizerApi.summarize('2026-12-06', { force: true, headerIds: ['h-1'] });
    expect(spy).toHaveBeenCalledWith(
      '/api/requisition-management/daily-requisition-summary-header/summarize/',
      { date: '2026-12-06', force: true, header_ids: ['h-1'] }
    );

    await summarizerApi.bulkDeleteLineItems(['l-1', 'l-2']);
    expect(spy).toHaveBeenLastCalledWith(
      '/api/requisition-management/daily-requisition-summary-line-item/bulk-delete/',
      { ids: ['l-1', 'l-2'] }
    );
  });

  it('exports Arch H workbench pages and validates createLineItemSchema', () => {
    expect(typeof RequisitionSummarizerPage).toBe('function');
    expect(typeof DailySiteRequisitionsPage).toBe('function');

    expect(
      createLineItemSchema.safeParse({
        project: '',
        requisition: '',
        requisition_line: '',
        header_type: '',
        paid: -5,
      }).success
    ).toBe(false);

    expect(
      createLineItemSchema.safeParse({
        project: 'PRJ-01',
        requisition: '12',
        requisition_line: '88',
        header_type: 'MATERIAL',
        paid: '1500.50',
        remarks: 'Site advance',
      }).success
    ).toBe(true);
  });
});
