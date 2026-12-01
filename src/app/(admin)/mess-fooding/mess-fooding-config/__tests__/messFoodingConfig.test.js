import { describe, it, expect, vi } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { MESS_FOODING_CONFIG } from '../config/module.config';
import { messFoodingApi } from '../utils/messFoodingApi';
import { messFoodingSchema, editMessFoodingSchema } from '../config/form.config';

vi.mock('@/utils/toast', () => ({
  showToast: vi.fn(),
}));

describe('Mess Fooding Config Module (Refactored)', () => {
  // 1. Generalized Config Test
  testModuleConfig(MESS_FOODING_CONFIG);

  // 2. Pure Configuration Module Settings (No Details Page)
  describe('Module Configuration Contract', () => {
    it('declares hasDetailsPage: false, isNavigation: false, and guideId', () => {
      expect(MESS_FOODING_CONFIG.hasDetailsPage).toBe(false);
      expect(MESS_FOODING_CONFIG.isNavigation).toBe(false);
      expect(MESS_FOODING_CONFIG.listActions).toEqual(['edit', 'history', 'delete']);
      expect(MESS_FOODING_CONFIG.recordLabel).toBe('location_name');
      expect(MESS_FOODING_CONFIG.guideId).toBe('mess-fooding-config');
      expect(typeof MESS_FOODING_CONFIG.emptyText).toBe('string');
    });
  });

  // 3. Generalized API Contract Test
  testCrudApi(messFoodingApi, {
    basePath: MESS_FOODING_CONFIG.apiBasePath,
    methods: ['get', 'getById', 'create', 'update', 'delete'],
  });

  // 4. Generalized Zod Schema Validation Test
  testZodSchema(messFoodingSchema, {
    validPayload: {
      company: 1,
      location: 10,
    },
    invalidCases: [
      {
        description: 'missing company',
        payload: {
          company: '',
          location: 10,
        },
        expectedPath: 'company',
        expectedError: 'required',
      },
      {
        description: 'missing location',
        payload: {
          company: 1,
          location: '',
        },
        expectedPath: 'location',
        expectedError: 'required',
      },
    ],
  });

  // 5. Strict Zod v4 Regression Tests
  describe('Strict Zod v4 Validation', () => {
    it('accepts numeric strings and parses them to numbers', () => {
      const result = messFoodingSchema.safeParse({ company: '2', location: '15' });
      expect(result.success).toBe(true);
      expect(result.data).toEqual({ company: 2, location: 15 });
    });

    it('rejects empty, null, undefined, zero, negative, and non-numeric values with clear messages', () => {
      for (const bad of ['', '   ', null, undefined, 0, -3, 'abc']) {
        const resCompany = messFoodingSchema.safeParse({ company: bad, location: 5 });
        expect(resCompany.success).toBe(false);
        expect(resCompany.error.issues[0].message).toMatch(/company is required/i);

        const resLocation = messFoodingSchema.safeParse({ company: 1, location: bad });
        expect(resLocation.success).toBe(false);
        expect(resLocation.error.issues[0].message).toMatch(/location is required/i);
      }
    });

    it('validates a valid edit payload', () => {
      const result = editMessFoodingSchema.safeParse({ company: 2, location: 5 });
      expect(result.success).toBe(true);
    });
  });

  // 6. Custom API Method Signatures
  describe('Custom API Contract', () => {
    it('defines getUtils and getDetail functions', () => {
      expect(typeof messFoodingApi.getUtils).toBe('function');
      expect(typeof messFoodingApi.getDetail).toBe('function');
      expect(typeof messFoodingApi.getModelHistory).toBe('function');
    });
  });

  // 7. Table Configuration Hook Contract
  describe('Table Configuration Hook Contract', () => {
    it('provides standard table columns with correct keys and actions without view', async () => {
      const { buildMessFoodingTableConfig } = await import(
        '../hooks/useMessFoodingTableConfig'
      );
      const { columns } = buildMessFoodingTableConfig();

      const columnKeys = columns.map((c) => c.key);
      expect(columnKeys).toEqual(['company_name', 'location_name']);
    });
  });

  // 8. Dedicated Modals Contract
  describe('Dedicated Modals Contract', () => {
    it('exports all dedicated modals as React functional components with valid imports', async () => {
      const { default: CreateMessFoodingModal } = await import(
        '../modals/CreateMessFoodingModal'
      );
      const { default: EditMessFoodingModal } = await import(
        '../modals/EditMessFoodingModal'
      );

      expect(typeof CreateMessFoodingModal).toBe('function');
      expect(typeof EditMessFoodingModal).toBe('function');
    });
  });

  // 9. Details Configuration Contract (3-Config Standard)
  describe('Details Configuration Contract', () => {
    it('exports messFoodingDetailConfig conforming to 3-config specification', async () => {
      const { default: detailConfig, MESS_FOODING_DETAILS_ACTIONS } = await import(
        '../config/detail.config'
      );

      expect(detailConfig).toBeDefined();
      expect(typeof detailConfig.title).toBe('function');
      expect(Array.isArray(detailConfig.sections)).toBe(true);
      expect(Array.isArray(MESS_FOODING_DETAILS_ACTIONS)).toBe(true);
    });
  });
});
