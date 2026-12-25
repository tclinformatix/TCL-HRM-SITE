import { describe, it, expect, vi, beforeEach } from 'vitest';
import BaseURL, { ERP_BASE_URL } from '@/components/utils/BaseURL';
import {
  createBulkApi,
  resolveBulkBaseUrl,
  isErpPath,
} from '@/components/bulk/bulkUploadApi';
import { defineTabConfig } from '@/config/featuresRegistry';
import { FEATURE_KEYS } from '@/config/featuresRegistry';

describe('Bulk Upload Routing (HRM vs ERP Dual-Backend)', () => {
  describe('resolveBulkBaseUrl', () => {
    it('routes HRM paths (like mess-fooding) to BaseURL (port 8000 / http://hrm.test)', () => {
      const messUrl = resolveBulkBaseUrl('/api/mess-fooding/mess-fooding-debited/bulk');
      expect(messUrl).toBe(BaseURL);
      expect(messUrl).toBe('http://hrm.test');

      const empUrl = resolveBulkBaseUrl('/api/employee/employee/bulk');
      expect(empUrl).toBe(BaseURL);

      const payrollUrl = resolveBulkBaseUrl('/api/service_payroll/payroll-records/bulk');
      expect(payrollUrl).toBe(BaseURL);
    });

    it('routes ERP paths (like inventory, procurement) to ERP_BASE_URL (port 4000 / http://erp.test)', () => {
      const invUrl = resolveBulkBaseUrl('/api/inventory-management/uom/bulk');
      expect(invUrl).toBe(ERP_BASE_URL);
      expect(invUrl).toBe('http://erp.test');

      const procUrl = resolveBulkBaseUrl('/api/procurement/purchase-orders/bulk');
      expect(procUrl).toBe(ERP_BASE_URL);

      const projUrl = resolveBulkBaseUrl('/api/project-management/projects/bulk');
      expect(projUrl).toBe(ERP_BASE_URL);

      const customerUrl = resolveBulkBaseUrl('/api/customer-management/customers/bulk');
      expect(customerUrl).toBe(ERP_BASE_URL);
      expect(isErpPath('/api/customer-management/customers/bulk')).toBe(true);

      const salesUrl = resolveBulkBaseUrl('/api/sales/quotations/bulk');
      expect(salesUrl).toBe(ERP_BASE_URL);

      const prodUrl = resolveBulkBaseUrl('/api/production/bom/bulk');
      expect(prodUrl).toBe(ERP_BASE_URL);

      const assetUrl = resolveBulkBaseUrl('/api/asset-management/asset/bulk');
      expect(assetUrl).toBe(ERP_BASE_URL);

      const sysUrl = resolveBulkBaseUrl('/api/system-manager/signatory/bulk');
      expect(sysUrl).toBe(ERP_BASE_URL);

      const supplierUrl = resolveBulkBaseUrl('/api/supplier-management/vendors/bulk');
      expect(supplierUrl).toBe(ERP_BASE_URL);
    });

    it('honors explicitly passed string baseUrl', () => {
      const custom = 'http://custom-host:9999';
      expect(resolveBulkBaseUrl('/api/mess-fooding/bulk', custom)).toBe(custom);
      expect(resolveBulkBaseUrl('/api/inventory-management/bulk', custom)).toBe(custom);
    });

    it('honors options object with explicit baseUrl or isHrm flag', () => {
      expect(resolveBulkBaseUrl('/api/custom', { isHrm: true })).toBe(BaseURL);
      expect(resolveBulkBaseUrl('/api/custom', { isHrm: false })).toBe(ERP_BASE_URL);
      expect(resolveBulkBaseUrl('/api/custom', { baseUrl: 'http://my-host' })).toBe('http://my-host');
    });
  });

  describe('createBulkApi', () => {
    beforeEach(() => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ data: [], pagination: { total: 0 } }),
      });
    });

    it('hits HRM BaseURL for mess-fooding bulk history without hardcoding port 4000', async () => {
      const messBulkApi = createBulkApi('/api/mess-fooding/mess-fooding-debited/bulk');
      await messBulkApi.history(1, { page: 1, pageSize: 10 });

      expect(global.fetch).toHaveBeenCalledTimes(1);
      const calledUrl = global.fetch.mock.calls[0][0];

      // Must be http://hrm.test, NEVER http://erp.test (port 4000)
      expect(calledUrl).toContain('http://hrm.test/api/mess-fooding/mess-fooding-debited/bulk/history/?company_id=1&page=1&page_size=10');
      expect(calledUrl).not.toContain('http://erp.test');
    });

    it('hits ERP_BASE_URL for ERP features like inventory bulk history', async () => {
      const invBulkApi = createBulkApi('/api/inventory-management/uom/bulk');
      await invBulkApi.history(1, { page: 1, pageSize: 10 });

      expect(global.fetch).toHaveBeenCalledTimes(1);
      const calledUrl = global.fetch.mock.calls[0][0];

      expect(calledUrl).toContain('http://erp.test/api/inventory-management/uom/bulk/history/?company_id=1&page=1&page_size=10');
    });
  });

  describe('defineTabConfig isHrm propagation', () => {
    it('sets isHrm: true on mess fooding collection records tab config', () => {
      const tabConfig = defineTabConfig(FEATURE_KEYS.MESS_FOODING_COLLECTION, {
        key: 'collection-records',
      });
      expect(tabConfig.isHrm).toBe(true);
      expect(tabConfig.featureName).toBe(FEATURE_KEYS.MESS_FOODING_COLLECTION);
    });
  });
});
