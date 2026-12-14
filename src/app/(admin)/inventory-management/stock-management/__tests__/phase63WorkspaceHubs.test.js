import { describe, expect, it } from 'vitest';
import { FEATURE_KEYS, inclusiveDayCount, todayDhaka } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import {
  buildAbcParetoConfig,
  buildAgingColumnConfig,
  buildValuationCategoryBarConfig,
  buildValuationStatusDonutConfig,
  defaultAnalyticsDateRange,
  formatAnalyticsAmount,
  getAgingBucketMeta,
} from '../components/analytics/analyticsChartConfigs';
import StockManagementPage from '../page';
import GLReconciliationPage from '../../gl-reconciliation/page';
import QcInspectionManagement from '../../qc-inspection/components/QcInspectionManagement';
import StockAdjustmentManagement from '../../stock-adjustment/components/StockAdjustmentManagement';
import ReceivablesPage from '../../../sales-management/receivables/page';
import RevenuePage from '../../../sales-management/revenue/page';
import ProductionExecutionPage from '../../../production-management/production-execution/page';
import { RECEIVABLES_CONFIG } from '../../../sales-management/receivables/config/module.config';
import { REVENUE_CONFIG } from '../../../sales-management/revenue/config/module.config';
import {
  EXECUTION_VIEW_CONFIGS,
  PRODUCTION_EXECUTION_CONFIG,
} from '../../../production-management/production-execution/config/module.config';
import { isoToday, monthStart } from '@/components/sales/salesHelpers';
import { dunningReminderSchema } from '@/components/sales/receivables/DunningTab';
import { revenueRunSchema } from '@/components/sales/revenue/RunsTab';

describe('Phase 6.3 — Arch E (Wave 3): Inventory, Sales & Production Hubs', () => {
  testModuleConfig(RECEIVABLES_CONFIG);
  testModuleConfig(REVENUE_CONFIG);
  testModuleConfig(PRODUCTION_EXECUTION_CONFIG);

  describe('Hub Page & Config Contracts', () => {
    it('exports all 7 Phase 6.3 workspace hub entry components', () => {
      expect(typeof StockManagementPage).toBe('function');
      expect(typeof GLReconciliationPage).toBe('function');
      expect(typeof QcInspectionManagement).toBe('function');
      expect(typeof StockAdjustmentManagement).toBe('function');
      expect(typeof ReceivablesPage).toBe('function');
      expect(typeof RevenuePage).toBe('function');
      expect(typeof ProductionExecutionPage).toBe('function');
    });

    it('preserves Receivables, Revenue, and Production Execution configs', () => {
      expect(RECEIVABLES_CONFIG.featureKey).toBe(FEATURE_KEYS.RECEIVABLES);
      expect(REVENUE_CONFIG.featureKey).toBe(FEATURE_KEYS.REVENUE);
      expect(PRODUCTION_EXECUTION_CONFIG.featureKey).toBe(FEATURE_KEYS.PRODUCTION_EXECUTION);
      expect(Object.keys(EXECUTION_VIEW_CONFIGS)).toEqual(['issues', 'logs', 'receipts']);
    });
  });

  describe('StockAnalyticsTab Decomposition & Dhaka Dates', () => {
    it('computes default analytics date range in Asia/Dhaka with 365-day lookback', () => {
      const { dateFrom, dateTo } = defaultAnalyticsDateRange();
      expect(dateTo).toBe(todayDhaka());
      expect(inclusiveDayCount(dateFrom, dateTo)).toBe(366);
    });

    it('builds deterministic ApexCharts configs for Valuation, Aging, and ABC views', () => {
      expect(buildValuationStatusDonutConfig(null, false)).toBeNull();
      expect(buildValuationCategoryBarConfig({ by_category: [] }, false)).toBeNull();
      expect(buildAgingColumnConfig(null, true)).toBeNull();
      expect(buildAbcParetoConfig({ items: [] }, false)).toBeNull();

      const donut = buildValuationStatusDonutConfig(
        {
          total_value: 1500,
          by_status: [
            { stock_status: 'AVAILABLE', value: 1200 },
            { stock_status: 'QUARANTINE', value: 300 },
          ],
        },
        false
      );
      expect(donut.series).toEqual([1200, 300]);
      expect(donut.options.labels).toEqual(['AVAILABLE', 'QUARANTINE']);

      const catBar = buildValuationCategoryBarConfig(
        { by_category: [{ category: 'Cement', value: 800 }, { category: '', value: 200 }] },
        true
      );
      expect(catBar.series[0].data).toEqual([800, 200]);
      expect(catBar.options.xaxis.categories).toEqual(['Cement', 'Uncategorized']);
      expect(catBar.options.yaxis.axisBorder.width).toBe(1);

      const aging = buildAgingColumnConfig(
        { buckets: { '0-30': 500, '31-60': 250, '61-90': 100, '90+': 50 } },
        false
      );
      expect(aging.series[0].data).toEqual([500, 250, 100, 50]);

      const pareto = buildAbcParetoConfig(
        {
          items: [
            { item_sku: 'SKU-1', consumption_value: 900, cumulative_pct: 60 },
            { item_name: 'Steel Rod', consumption_value: 600, cumulative_pct: 100 },
          ],
        },
        false
      );
      expect(pareto.options.xaxis.categories).toEqual(['SKU-1', 'Steel Rod']);
      expect(pareto.series[0].data).toEqual([900, 600]);
      expect(pareto.series[1].data).toEqual([60, 100]);

      expect(formatAnalyticsAmount(12.5)).toBe('12.500');
      expect(Object.keys(getAgingBucketMeta(false))).toEqual(['0-30', '31-60', '61-90', '90+']);
    });
  });

  describe('Sales Hub Schemas & Dhaka Date Helpers', () => {
    it('uses todayDhaka() inside salesHelpers isoToday()', () => {
      const today = todayDhaka();
      expect(isoToday()).toBe(today);
      expect(monthStart(today)).toBe(`${today.slice(0, 7)}-01`);
    });

    it('validates dunningReminderSchema', () => {
      expect(
        dunningReminderSchema.safeParse({
          level: '2',
          reminder_date: '2026-12-08',
          note: 'Second follow-up',
        }).success
      ).toBe(true);
      expect(
        dunningReminderSchema.safeParse({
          level: '4',
          reminder_date: '2026-12-08',
        }).success
      ).toBe(false);
      expect(
        dunningReminderSchema.safeParse({
          level: '1',
          reminder_date: '',
        }).success
      ).toBe(false);
    });

    it('validates revenueRunSchema', () => {
      expect(
        revenueRunSchema.safeParse({
          run_type: 'DEFERRED_RELEASE',
          month: '2026-12',
          notes: 'December release',
        }).success
      ).toBe(true);
      expect(
        revenueRunSchema.safeParse({
          run_type: 'ACCRUAL',
          month: '2026-12-31',
        }).success
      ).toBe(false);
      expect(
        revenueRunSchema.safeParse({
          run_type: 'INVALID',
          month: '2026-12',
        }).success
      ).toBe(false);
    });
  });
});
