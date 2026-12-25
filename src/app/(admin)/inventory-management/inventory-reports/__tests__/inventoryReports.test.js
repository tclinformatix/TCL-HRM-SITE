import { describe, it, expect } from 'vitest';
import { getFeature } from '@/config/featuresRegistry';
import { testReportHubConfig } from '@/__tests__/testKit';
import { INVENTORY_REPORTS_CONFIG } from '../config/module.config';
import {
  inventoryReportApi,
  REPORTS_BASE_PATH,
  reportPdfPath,
} from '../utils/inventoryReportApi';
import InventoryReportsPage from '../page.jsx';

testReportHubConfig(INVENTORY_REPORTS_CONFIG, inventoryReportApi, {
  isHrm: false,
  sampleSlug: 'stock-summary',
});

describe('Inventory Reports Hub', () => {
  it('is registered in ERP_FEATURES with dependent project filter keys', () => {
    const feature = getFeature('inventory-reports');
    expect(feature).toBeDefined();
    expect(feature.isHrm).toBe(false);
    expect(feature.url).toBe('/inventory-management/inventory-reports');
    expect(INVENTORY_REPORTS_CONFIG.apiBasePath).toBe(REPORTS_BASE_PATH);
    expect(INVENTORY_REPORTS_CONFIG.dependentFilterKeys).toEqual(['project', 'project_id']);
  });

  it('preserves full shared engine surface plus legacy explorer helpers', () => {
    expect(typeof inventoryReportApi.lookup).toBe('function');
    expect(typeof inventoryReportApi.getCompanies).toBe('function');
    expect(typeof inventoryReportApi.getLedgerUtils).toBe('function');
    expect(typeof inventoryReportApi.fetchBalance).toBe('function');
    expect(typeof inventoryReportApi.fetchLedger).toBe('function');
    expect(typeof inventoryReportApi.fetchValuation).toBe('function');
    expect(typeof inventoryReportApi.fetchGLRecon).toBe('function');
    expect(reportPdfPath('item-master')).toBe(
      '/api/inventory-management/reports/item-master/pdf/'
    );
  });

  it('exports a valid React page component', () => {
    expect(typeof InventoryReportsPage).toBe('function');
  });
});
