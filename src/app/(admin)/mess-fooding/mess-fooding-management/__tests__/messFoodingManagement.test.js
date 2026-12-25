import { describe, it, expect, vi } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { MESS_FOODING_MANAGEMENT_CONFIG } from '../config/module.config';
import { messFoodingManagementApi } from '../utils/messFoodingManagementApi';
import { messFoodingCollectionApi, messFoodingDebitedBulkApi } from '../utils/messFoodingCollectionApi';
import { messFoodingDisbursementApi } from '../utils/messFoodingDisbursementApi';
import {
  messFoodingHeaderSchema,
  editMessFoodingHeaderSchema,
  messFoodingHeaderFormConfig,
} from '../config/form.config';
import {
  messFoodingManagementDetailConfig,
  MESS_FOODING_MANAGEMENT_DETAILS_ACTIONS,
} from '../config/detail.config';
import { COLLECTION_RECORDS_TAB_CONFIG } from '../tabs/collection-records/config/tab.config';
import { DISBURSEMENTS_TAB_CONFIG } from '../tabs/disbursements/config/tab.config';
import { CANONICAL_ACTIONS } from '@/core/components/details/canonicalActions';

vi.mock('@/utils/toast', () => ({
  showToast: vi.fn(),
}));

describe('Mess Fooding Management Module (Archetype A Refactored)', () => {
  // 1. Generalized Config Contract Test
  testModuleConfig(MESS_FOODING_MANAGEMENT_CONFIG);

  // 2. Lifecycle Module Settings (Archetype A with Details Page)
  describe('Module Configuration Contract', () => {
    it('declares hasDetailsPage: true, isNavigation: true, guideId, and detailGuideId', () => {
      expect(MESS_FOODING_MANAGEMENT_CONFIG.hasDetailsPage).toBe(true);
      expect(MESS_FOODING_MANAGEMENT_CONFIG.isNavigation).toBe(true);
      expect(MESS_FOODING_MANAGEMENT_CONFIG.listActions).toEqual(['view', 'history']);
      expect(typeof MESS_FOODING_MANAGEMENT_CONFIG.recordLabel).toBe('function');
      expect(MESS_FOODING_MANAGEMENT_CONFIG.filterKeys).toEqual([
        'mess_fooding',
        'pay_period',
        'status',
      ]);
      expect(MESS_FOODING_MANAGEMENT_CONFIG.guideId).toBe('mess-fooding-management');
      expect(MESS_FOODING_MANAGEMENT_CONFIG.detailGuideId).toBe('mess-fooding-management/detail');
    });

    it('resolves recordLabel for both list rows and detail records', () => {
      expect(
        MESS_FOODING_MANAGEMENT_CONFIG.recordLabel({
          mess_fooding_location: 'Head Office',
          pay_period_name: 'December 2026',
        })
      ).toBe('Head Office — December 2026');

      expect(
        MESS_FOODING_MANAGEMENT_CONFIG.recordLabel({
          mess_fooding_information: { location_name: 'PMP Gazipur' },
          pay_period_information: { period_name: 'June 2026' },
        })
      ).toBe('PMP Gazipur — June 2026');
    });
  });

  // 3. Generalized API Contract Test
  testCrudApi(messFoodingManagementApi, {
    basePath: MESS_FOODING_MANAGEMENT_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  // 4. Generalized Zod Schema Validation Test
  testZodSchema(messFoodingHeaderSchema, {
    validPayload: {
      company: 1,
      mess_fooding: 5,
      pay_period: 12,
    },
    invalidCases: [
      {
        description: 'missing company',
        payload: {
          company: '',
          mess_fooding: 5,
          pay_period: 12,
        },
        expectedPath: 'company',
        expectedError: 'required',
      },
      {
        description: 'missing mess_fooding location',
        payload: {
          company: 1,
          mess_fooding: '',
          pay_period: 12,
        },
        expectedPath: 'mess_fooding',
        expectedError: 'required',
      },
      {
        description: 'missing pay_period',
        payload: {
          company: 1,
          mess_fooding: 5,
          pay_period: '',
        },
        expectedPath: 'pay_period',
        expectedError: 'required',
      },
    ],
  });

  // 5. Strict Zod v4 & Form Config Contract Tests
  describe('Strict Zod v4 & Form Config Contract', () => {
    it('coerces numeric strings cleanly and rejects invalid inputs', () => {
      const ok = messFoodingHeaderSchema.safeParse({
        company: '1',
        mess_fooding: '5',
        pay_period: '27',
      });
      expect(ok.success).toBe(true);
      expect(ok.data).toEqual({ company: 1, mess_fooding: 5, pay_period: 27 });

      for (const bad of ['', '  ', null, undefined, 0, -2, 'xyz']) {
        expect(
          messFoodingHeaderSchema.safeParse({ company: bad, mess_fooding: 5, pay_period: 27 }).success
        ).toBe(false);
        expect(
          messFoodingHeaderSchema.safeParse({ company: 1, mess_fooding: bad, pay_period: 27 }).success
        ).toBe(false);
        expect(
          messFoodingHeaderSchema.safeParse({ company: 1, mess_fooding: 5, pay_period: bad }).success
        ).toBe(false);
      }
    });

    it('validates a valid edit payload and hydrates initialValues / transformSubmit', () => {
      const result = editMessFoodingHeaderSchema.safeParse({
        company: 2,
        mess_fooding: 6,
        pay_period: 15,
      });
      expect(result.success).toBe(true);

      expect(Array.isArray(messFoodingHeaderFormConfig.fields)).toBe(true);
      expect(messFoodingHeaderFormConfig.fields.map((f) => f.name)).toEqual([
        'company',
        'mess_fooding',
        'pay_period',
      ]);
      expect(typeof messFoodingHeaderFormConfig.utilsApi).toBe('function');

      const hydrated = messFoodingHeaderFormConfig.initialValues({
        mess_fooding_information: { pk: 1, location_name: 'Head Office' },
        pay_period_information: { id: 27, company: 1, period_name: 'December 2026' },
      });
      expect(hydrated).toEqual({ company: 1, mess_fooding: 1, pay_period: 27 });

      expect(
        messFoodingHeaderFormConfig.transformSubmit({ company: 1, mess_fooding: 5, pay_period: 27 })
      ).toEqual({ mess_fooding: 5, pay_period: 27 });
    });
  });

  // 6. Custom API Method Signatures & Consolidated Sub-Tab APIs
  describe('Custom API Contract', () => {
    it('defines submit, finalize, bulkSubmit, bulkFinalize, exportPdf, and getUtils methods', () => {
      expect(typeof messFoodingManagementApi.getUtils).toBe('function');
      expect(typeof messFoodingManagementApi.getDetail).toBe('function');
      expect(typeof messFoodingManagementApi.submit).toBe('function');
      expect(typeof messFoodingManagementApi.finalize).toBe('function');
      expect(typeof messFoodingManagementApi.bulkSubmit).toBe('function');
      expect(typeof messFoodingManagementApi.bulkFinalize).toBe('function');
      expect(typeof messFoodingManagementApi.exportPdf).toBe('function');
      expect(typeof messFoodingManagementApi.getModelHistory).toBe('function');
    });

    it('exposes consolidated collection & disbursement tab APIs and bulk API', () => {
      expect(typeof messFoodingCollectionApi.get).toBe('function');
      expect(typeof messFoodingCollectionApi.create).toBe('function');
      expect(typeof messFoodingCollectionApi.update).toBe('function');
      expect(typeof messFoodingCollectionApi.delete).toBe('function');
      expect(typeof messFoodingCollectionApi.exportExcel).toBe('function');
      expect(messFoodingDebitedBulkApi).toBeDefined();
      expect(typeof messFoodingDisbursementApi.get).toBe('function');
      expect(typeof messFoodingDisbursementApi.create).toBe('function');
      expect(typeof messFoodingDisbursementApi.update).toBe('function');
      expect(typeof messFoodingDisbursementApi.delete).toBe('function');
    });
  });

  // 7. Table Configuration Hook Contract
  describe('Table Configuration Hook Contract', () => {
    it('provides standard table columns with correct keys without returning actions', async () => {
      const { buildMessFoodingManagementTableConfig } = await import(
        '../hooks/useMessFoodingManagementTableConfig'
      );
      const { columns } = buildMessFoodingManagementTableConfig();

      const columnKeys = columns.map((c) => c.key);
      expect(columnKeys).toEqual([
        'mess_fooding_location',
        'pay_period_name',
        'status',
        'total_disbursed',
        'total_collectable',
        'total_collected',
        'net_balance',
      ]);
    });
  });

  // 8. Details Configuration, KPIs, Sections, Workflow & Tab Registry Contract
  describe('Details Configuration Contract', () => {
    it('exports detailConfig conforming to 3-config specification with tab registry and guidance anchors', () => {
      expect(messFoodingManagementDetailConfig).toBeDefined();
      expect(messFoodingManagementDetailConfig.guideId).toBe('mess-fooding-management/detail');
      expect(messFoodingManagementDetailConfig.statsGuideAnchor).toBe(
        'mess-fooding-management/detail.kpis'
      );
      expect(typeof messFoodingManagementDetailConfig.title).toBe('function');
      expect(Array.isArray(messFoodingManagementDetailConfig.sections)).toBe(true);
      expect(Array.isArray(MESS_FOODING_MANAGEMENT_DETAILS_ACTIONS)).toBe(true);
      expect(MESS_FOODING_MANAGEMENT_DETAILS_ACTIONS).toContain('submit');
      expect(MESS_FOODING_MANAGEMENT_DETAILS_ACTIONS).toContain('finalize');
      expect(MESS_FOODING_MANAGEMENT_DETAILS_ACTIONS).toContain('export');
      expect(CANONICAL_ACTIONS.finalize).toBeDefined();
      expect(CANONICAL_ACTIONS.finalize.recordKey).toBe('can_finalize');

      const tabs = messFoodingManagementDetailConfig.tabs;
      expect(Array.isArray(tabs)).toBe(true);
      expect(tabs.length).toBe(2);
      expect(tabs.map((t) => t.key)).toEqual(['collection-records', 'disbursements']);
      expect(COLLECTION_RECORDS_TAB_CONFIG.rowKey).toBe('pk');
      expect(DISBURSEMENTS_TAB_CONFIG.rowKey).toBe('pk');
    });

    it('resolves KPI stats and Header & Pay Period section values from backend detail payload', () => {
      const sampleRecord = {
        pk: 18,
        mess_fooding_information: {
          pk: 1,
          company_name: 'Tanvir Constructions Limited',
          location_name: 'Head Office',
        },
        pay_period_information: {
          id: 27,
          company: 1,
          company_name: 'Tanvir Constructions Limited',
          period_name: 'December 2026',
          start_date: '2026-12-01',
          end_date: '2026-12-31',
          status: 'OPEN',
        },
        status: 'Draft',
        total_disbursed: '500000.00',
        total_collectable: '3900.00',
        total_collected: '0.00',
        net_balance: '496100.00',
      };

      const statValues = messFoodingManagementDetailConfig.stats.map((s) => s.value(sampleRecord));
      expect(statValues[0]).toContain('500,000.00');
      expect(statValues[1]).toContain('3,900.00');
      expect(statValues[2]).toContain('0.00');
      expect(statValues[3]).toContain('496,100.00');

      const fields = messFoodingManagementDetailConfig.sections[0].fields;
      const resolved = Object.fromEntries(fields.map((f) => [f.key, f.value(sampleRecord)]));
      expect(resolved.company_name).toBe('Tanvir Constructions Limited');
      expect(resolved.location_name).toBe('Head Office');
      expect(resolved.period_name).toBe('December 2026');
      expect(resolved.pay_period_window).toContain('2026');
      expect(resolved.pay_period_status).toBe('OPEN');
    });
  });

  // 9. Dedicated Modals Contract
  describe('Dedicated Modals Contract', () => {
    it('exports CreateMessFoodingHeaderModal and EditMessFoodingHeaderModal as React components', async () => {
      const { default: CreateMessFoodingHeaderModal } = await import(
        '../modals/CreateMessFoodingHeaderModal'
      );
      const { default: EditMessFoodingHeaderModal } = await import(
        '../modals/EditMessFoodingHeaderModal'
      );
      expect(typeof CreateMessFoodingHeaderModal).toBe('function');
      expect(typeof EditMessFoodingHeaderModal).toBe('function');
    });
  });
});
