import { describe, it, expect, vi, beforeEach } from 'vitest';
import { erpHttp, parseDropdownOptions, getDropdownConfig } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import { VENDOR_TYPES_CONFIG } from '../config/module.config';
import {
  vendorTypeSchema,
  vendorTypeAttributeSchema,
  normalizeVendorTypePayload,
  normalizeVendorTypeAttributePayload,
} from '../config/form.config';
import {
  vendorTypeApi,
  VENDOR_TYPES_BASE_PATH,
  VENDOR_COMPANIES_UTILS_URL,
  withCompanyScope,
} from '../../vendors/utils/vendorApi';

describe('Vendor Types Module (Pilot C — System B)', () => {
  testModuleConfig(VENDOR_TYPES_CONFIG);

  testCrudApi(vendorTypeApi, {
    basePath: VENDOR_TYPES_BASE_PATH,
    utilsBasePath: VENDOR_COMPANIES_UTILS_URL,
    client: erpHttp,
    updateMethod: 'patch',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(vendorTypeSchema, {
    validPayload: {
      name: 'Material Supplier',
      description: 'Supplies construction materials',
      is_active: true,
    },
    invalidCases: [
      {
        description: 'empty name',
        payload: { name: '', is_active: true },
        expectedPath: 'name',
      },
      {
        description: 'whitespace-only name',
        payload: { name: '   ', is_active: true },
        expectedPath: 'name',
      },
    ],
  });

  testZodSchema(vendorTypeAttributeSchema, {
    validPayload: {
      key: 'tier_grade',
      label: 'Tier Grade',
      data_type: 'SELECT',
      is_required: false,
      options: 'A, B, C',
      order: 1,
    },
    invalidCases: [
      {
        description: 'missing key',
        payload: { key: '', label: 'Trade License', data_type: 'TEXT' },
        expectedPath: 'key',
      },
      {
        description: 'key starting with digit',
        payload: { key: '123_invalid', label: 'Bad Key', data_type: 'TEXT' },
        expectedPath: 'key',
      },
      {
        description: 'missing label',
        payload: { key: 'trade_license', label: '', data_type: 'TEXT' },
        expectedPath: 'label',
      },
      {
        description: 'SELECT attribute without options',
        payload: { key: 'grade', label: 'Grade', data_type: 'SELECT', options: '' },
        expectedPath: 'options',
      },
      {
        description: 'MULTISELECT attribute with blank options',
        payload: { key: 'tags', label: 'Tags', data_type: 'MULTISELECT', options: ' , ' },
        expectedPath: 'options',
      },
    ],
  });

  describe('Payload Normalizers & Attribute Upsert/Delete Contracts', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it('normalizes vendor type payload cleanly', () => {
      expect(
        normalizeVendorTypePayload({
          name: '  Raw Material Supplier  ',
          description: '  Bulk cement & steel  ',
          is_active: true,
        })
      ).toEqual({
        name: 'Raw Material Supplier',
        description: 'Bulk cement & steel',
        is_active: true,
      });
    });

    it('parses comma-separated options only for SELECT / MULTISELECT attributes', () => {
      expect(
        normalizeVendorTypeAttributePayload({
          key: 'grade',
          label: 'Grade',
          data_type: 'SELECT',
          is_required: true,
          options: ' A, B , , C ',
          order: 2,
        })
      ).toEqual({
        key: 'grade',
        label: 'Grade',
        data_type: 'SELECT',
        is_required: true,
        options: ['A', 'B', 'C'],
        order: 2,
      });

      expect(
        normalizeVendorTypeAttributePayload({
          key: 'license_no',
          label: 'License No',
          data_type: 'TEXT',
          is_required: false,
          options: 'ignored',
          order: 0,
        }).options
      ).toEqual([]);
    });

    it('calls upsert-attribute and delete-attribute with company_id query param', async () => {
      const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ id: 'attr-1' });

      await vendorTypeApi.upsertAttribute('type-1', 'co-1', {
        key: 'trade_license',
        label: 'Trade License',
        data_type: 'TEXT',
      });
      expect(postSpy).toHaveBeenCalledWith(
        `${VENDOR_TYPES_BASE_PATH}/type-1/upsert-attribute/`,
        { key: 'trade_license', label: 'Trade License', data_type: 'TEXT' },
        { params: { company_id: 'co-1' } }
      );

      await vendorTypeApi.deleteAttribute('type-1', 'co-1', 'attr-1');
      expect(postSpy).toHaveBeenCalledWith(
        `${VENDOR_TYPES_BASE_PATH}/type-1/delete-attribute/`,
        { attribute_id: 'attr-1' },
        { params: { company_id: 'co-1' } }
      );
    });

    it('forwards company_id on scoped delete and create via withCompanyScope', async () => {
      const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValueOnce({ id: 't-new' });
      const delSpy = vi.spyOn(erpHttp, 'delete').mockResolvedValueOnce({ message: 'Deleted' });

      const scoped = withCompanyScope(vendorTypeApi, 'co-9');
      await scoped.create({ name: 'Consultant', is_active: true });
      expect(postSpy).toHaveBeenCalledWith(
        `${VENDOR_TYPES_BASE_PATH}/create-type/`,
        { name: 'Consultant', is_active: true },
        { params: { company_id: 'co-9' } }
      );

      await scoped.delete('t-old');
      expect(delSpy).toHaveBeenCalledWith(
        `${VENDOR_TYPES_BASE_PATH}/t-old/delete-type/`,
        { params: { company_id: 'co-9' } }
      );
    });

    it('supports System B /dropdown/ lookup with client search filtering and registry parsing', async () => {
      const rows = [
        { id: '1', code: 'MATERIAL_SUPPLIER', name: 'Material Supplier' },
        { id: '2', code: 'SUBCONTRACTOR', name: 'Subcontractor' },
      ];
      const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue(rows);

      const filtered = await vendorTypeApi.dropdown({ company_id: 'co-1', search: 'sub' });
      expect(getSpy).toHaveBeenCalledWith(`${VENDOR_TYPES_BASE_PATH}/dropdown/`, {
        params: { company_id: 'co-1' },
      });
      expect(filtered).toEqual([{ id: '2', code: 'SUBCONTRACTOR', name: 'Subcontractor' }]);

      const cfg = getDropdownConfig('erp_vendor_type');
      expect(cfg.protocol).toBe('lookup');
      expect(cfg.queryParamKey).toBe('type_code');
      const parsed = parseDropdownOptions(rows, cfg);
      expect(parsed).toEqual([
        { value: 'MATERIAL_SUPPLIER', label: 'Material Supplier', raw: rows[0] },
        { value: 'SUBCONTRACTOR', label: 'Subcontractor', raw: rows[1] },
      ]);
    });
  });
});
