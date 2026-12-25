import { describe, it, expect, vi, beforeEach } from 'vitest';
import { erpHttp } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit';
import { APPROVED_REQUISITIONS_CONFIG } from '../config/module.config';
import { approvedRequisitionApi } from '../utils/approvedRequisitionApi';
import {
  REQUISITION_BASE_PATH,
  REQUISITION_UTILS_URL,
} from '../../requisition-list/utils/requisitionApi';

testModuleConfig(APPROVED_REQUISITIONS_CONFIG);

describe('Approved Requisitions — API & Config Contracts', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('marks module as ERP (isHrm === false)', () => {
    expect(APPROVED_REQUISITIONS_CONFIG.isHrm).toBe(false);
    expect(APPROVED_REQUISITIONS_CONFIG.filterKeys).toEqual([
      'erp_requisition_project',
      'erp_requisition_priority',
      'erp_raised_for_po',
    ]);
  });

  it('always forces status=APPROVED on list GET requests via erpHttp', async () => {
    const spy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({ results: [], pagination: {} });
    await approvedRequisitionApi.get({ company_id: 'comp-1', page: 1, page_size: 10, priority: 'HIGH' });
    expect(spy).toHaveBeenCalledWith(
      `${REQUISITION_BASE_PATH}/fetch-requisitions/`,
      {
        params: expect.objectContaining({
          company_id: 'comp-1',
          status: 'APPROVED',
          priority: 'HIGH',
        }),
      }
    );
  });

  it('points getUtils at sibling informations/utils/ endpoint', async () => {
    const spy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({ companies: [] });
    await approvedRequisitionApi.getUtils({ static: 'true' });
    expect(spy).toHaveBeenCalledWith(REQUISITION_UTILS_URL, {
      params: { static: 'true' },
    });
  });

  it('unwraps line items and total_amount from by-requisition endpoint', async () => {
    vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({
      line_items: [{ id: 'li-1', item_name: 'Cement' }],
      total_amount: '15000.00',
    });
    const res = await approvedRequisitionApi.getLineItems('req-99');
    expect(res).toEqual({
      items: [{ id: 'li-1', item_name: 'Cement' }],
      total: '15000.00',
    });
  });
});
