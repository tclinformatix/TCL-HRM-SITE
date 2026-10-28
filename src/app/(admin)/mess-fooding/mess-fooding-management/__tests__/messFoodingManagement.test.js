import { describe, it, expect, vi } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { MESS_FOODING_MANAGEMENT_CONFIG } from '../config/module.config';
import { messFoodingManagementApi } from '../utils/messFoodingManagementApi';
import {
  messFoodingHeaderSchema,
  editMessFoodingHeaderSchema,
} from '../config/form.config';
import {
  messFoodingManagementDetailConfig,
  MESS_FOODING_MANAGEMENT_DETAILS_ACTIONS,
} from '../config/detail.config';

vi.mock('@/utils/toast', () => ({
  showToast: vi.fn(),
}));

describe('Mess Fooding Management Module (Archetype A Refactored)', () => {
  // 1. Generalized Config Contract Test
  testModuleConfig(MESS_FOODING_MANAGEMENT_CONFIG);

  // 2. Lifecycle Module Settings (Archetype A with Details Page)
  describe('Module Configuration Contract', () => {
    it('declares hasDetailsPage: true and isNavigation: true', () => {
      expect(MESS_FOODING_MANAGEMENT_CONFIG.hasDetailsPage).toBe(true);
      expect(MESS_FOODING_MANAGEMENT_CONFIG.isNavigation).toBe(true);
      expect(MESS_FOODING_MANAGEMENT_CONFIG.listActions).toEqual(['view', 'history']);
      expect(typeof MESS_FOODING_MANAGEMENT_CONFIG.recordLabel).toBe('function');
      expect(MESS_FOODING_MANAGEMENT_CONFIG.filterKeys).toEqual([
        'mess_fooding',
        'pay_period',
        'status',
      ]);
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

  // 5. Edit Schema Validation Test
  describe('Edit Mess Fooding Header Schema Validation', () => {
    it('validates a valid edit payload', () => {
      const validPayload = {
        company: 2,
        mess_fooding: 6,
        pay_period: 15,
      };
      const result = editMessFoodingHeaderSchema.safeParse(validPayload);
      expect(result.success).toBe(true);
    });
  });

  // 6. Custom API Method Signatures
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

  // 8. Details Configuration & Tab Registry Contract
  describe('Details Configuration Contract', () => {
    it('exports detailConfig conforming to 3-config specification with tab registry', () => {
      expect(messFoodingManagementDetailConfig).toBeDefined();
      expect(typeof messFoodingManagementDetailConfig.title).toBe('function');
      expect(Array.isArray(messFoodingManagementDetailConfig.sections)).toBe(true);
      expect(Array.isArray(MESS_FOODING_MANAGEMENT_DETAILS_ACTIONS)).toBe(true);
      expect(MESS_FOODING_MANAGEMENT_DETAILS_ACTIONS).toContain('submit');
      expect(MESS_FOODING_MANAGEMENT_DETAILS_ACTIONS).toContain('finalize');

      const tabs = messFoodingManagementDetailConfig.tabs;
      expect(Array.isArray(tabs)).toBe(true);
      expect(tabs.length).toBe(2);
      expect(tabs.map((t) => t.key)).toEqual(['collection-records', 'disbursements']);
    });
  });

  // 9. Dedicated Modals Contract
  describe('Dedicated Modals Contract', () => {
    it('exports CreateMessFoodingHeaderModal as a React functional component', async () => {
      const { default: CreateMessFoodingHeaderModal } = await import(
        '../modals/CreateMessFoodingHeaderModal'
      );
      expect(typeof CreateMessFoodingHeaderModal).toBe('function');
    });
  });
});
