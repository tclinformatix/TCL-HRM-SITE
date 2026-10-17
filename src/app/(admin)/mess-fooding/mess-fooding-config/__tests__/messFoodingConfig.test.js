import { describe, it, expect, vi } from 'vitest';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';

import { MESS_FOODING_CONFIG } from '../config/module.config';
import { messFoodingApi } from '../utils/messFoodingApi';
import { messFoodingSchema, editMessFoodingSchema } from '../schemas/messFoodingSchema';

vi.mock('@/utils/toast', () => ({
  showToast: vi.fn(),
}));

describe('Mess Fooding Config Module (Refactored)', () => {
  // 1. Generalized Config Test
  testModuleConfig(MESS_FOODING_CONFIG);

  // 2. Pure Configuration Module Settings (No Details Page)
  describe('Module Configuration Contract', () => {
    it('declares hasDetailsPage: false and isNavigation: false', () => {
      expect(MESS_FOODING_CONFIG.hasDetailsPage).toBe(false);
      expect(MESS_FOODING_CONFIG.isNavigation).toBe(false);
      expect(MESS_FOODING_CONFIG.listActions).toEqual(['edit', 'history', 'delete']);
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

  // 5. Edit Schema Validation Test
  describe('Edit Mess Fooding Schema Validation', () => {
    it('validates a valid edit payload', () => {
      const validPayload = {
        company: 2,
        location: 5,
      };
      const result = editMessFoodingSchema.safeParse(validPayload);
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
      const { columns, actions } = buildMessFoodingTableConfig();

      expect(actions).toEqual(['edit', 'history', 'delete']);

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
});
