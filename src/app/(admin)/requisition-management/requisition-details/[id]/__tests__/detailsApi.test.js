import { describe, it, expect, vi, beforeEach } from 'vitest';
vi.mock('@/utils/openPdfPreview', () => ({ openPdfPreview: vi.fn() }));
import { openPdfPreview } from '@/utils/openPdfPreview';
import { erpHttp } from '@/core';
import { detailsApi } from '../utils/detailsApi';
import { REQUISITION_UTILS_URL } from '../../../requisition-list/utils/requisitionApi';

describe('Requisition Details API — erpHttp & MetadataBuilder Contracts', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('sends ?static=true on getLineHeaderTypes()', async () => {
    const spy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({ header_type: { BOQ_ITEM: 'BOQ Item' } });
    await detailsApi.getLineHeaderTypes();
    expect(spy).toHaveBeenCalledWith(
      '/api/requisition-management/requisition-management-utils/lines/informations/utils/',
      { params: { static: 'true' } }
    );
  });

  it('forwards explicit MetadataBuilder flags on getUtils()', async () => {
    const spy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({ unit: { results: [] } });
    await detailsApi.getUtils({
      company_id: 'comp-1',
      project_code: 'PRJ-01',
      unit: 'true',
      project_works: 'true',
    });
    expect(spy).toHaveBeenCalledWith(REQUISITION_UTILS_URL, {
      params: {
        company_id: 'comp-1',
        project_code: 'PRJ-01',
        unit: 'true',
        project_works: 'true',
      },
    });
  });

  it('calls getItemTypes and fetchByParams on erpHttp', async () => {
    const spy = vi.spyOn(erpHttp, 'get').mockResolvedValue([]);
    await detailsApi.getItemTypes();
    expect(spy).toHaveBeenCalledWith(
      '/api/requisition-management/requisition-management-utils/requisition-item-types/'
    );

    await detailsApi.fetchByParams({ item_id: 'it-1', project_code: 'PRJ-01', page: 1 });
    expect(spy).toHaveBeenLastCalledWith(
      '/api/requisition-management/requisition-management-utils/fetch-by-params/',
      { params: { item_id: 'it-1', project_code: 'PRJ-01', page: 1 } }
    );
  });

  it('routes submit, reopen, adjustLineQuantities, and addMultipleToToday through erpHttp.post', async () => {
    const spy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ ok: true });

    await detailsApi.submitRequisition('req-1');
    expect(spy).toHaveBeenCalledWith('/api/requisition-management/requisitions/req-1/submit-requisition/');

    await detailsApi.reopenRequisition('req-1');
    expect(spy).toHaveBeenCalledWith('/api/requisition-management/requisitions/req-1/reopen-requisition/');

    await detailsApi.adjustLineQuantities('req-1', {
      lines: [{ line_id: 'li-1', quantity: 5 }],
      reason: 'Budget cap',
    });
    expect(spy).toHaveBeenCalledWith(
      '/api/requisition-management/requisitions/req-1/adjust-line-quantities/',
      { lines: [{ line_id: 'li-1', quantity: 5 }], reason: 'Budget cap' }
    );

    await detailsApi.addMultipleToToday({ line_item_ids: ['li-1'], header_type: 'BOQ_ITEM' });
    expect(spy).toHaveBeenCalledWith(
      '/api/requisition-management/line-items/add-multiple-to-today/',
      { line_item_ids: ['li-1'], header_type: 'BOQ_ITEM' }
    );
  });

  it('opens the item history PDF in a new tab and downloads Excel via erpHttp.blob', async () => {
    const blob = new Blob(['data']);
    const spy = vi.spyOn(erpHttp, 'blob').mockResolvedValue(blob);

    detailsApi.openItemHistoryPdf({ item_id: 'it-1' });
    expect(openPdfPreview).toHaveBeenCalledWith({
      path: '/api/requisition-management/item-requisition-history-export/pdf/',
      query: '?item_id=it-1',
    });
    expect(spy).not.toHaveBeenCalled();

    await detailsApi.exportItemHistoryExcel({ item_id: 'it-1' });
    expect(spy).toHaveBeenLastCalledWith(
      '/api/requisition-management/item-requisition-history-export/excel/',
      { params: { item_id: 'it-1' } }
    );
  });
});
