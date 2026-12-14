import { describe, it, expect, vi, beforeEach } from 'vitest';
import { erpHttp, getDropdownConfig } from '@/core';
import { testModuleConfig } from '@/__tests__/testKit/testModuleConfig';
import { testCrudApi } from '@/__tests__/testKit/testCrudApi';
import { testZodSchema } from '@/__tests__/testKit/testZodSchema';
import {
  VENDORS_CONFIG,
  VENDOR_TYPES_TAB_CONFIG,
  VENDOR_CAPABILITIES_TAB_CONFIG,
} from '../config/module.config';
import { VENDORS_DETAIL_CONFIG } from '../config/detail.config';
import {
  vendorSchema,
  assignTypeSchema,
  capabilityMetaSchema,
  normalizeVendorPayload,
  normalizeCapabilityMetaPayload,
} from '../config/form.config';
import {
  vendorCrudApi,
  vendorApi,
  VENDORS_BASE_PATH,
  VENDOR_COMPANIES_UTILS_URL,
  withCompanyScope,
} from '../utils/vendorApi';

describe('Vendors Module (Pilot C — System B /dropdown/ & Capabilities)', () => {
  testModuleConfig(VENDORS_CONFIG);

  testCrudApi(vendorCrudApi, {
    basePath: VENDORS_BASE_PATH,
    utilsBasePath: VENDOR_COMPANIES_UTILS_URL,
    client: erpHttp,
    updateMethod: 'patch',
    methods: ['get', 'getById', 'create', 'update', 'delete', 'getUtils'],
  });

  testZodSchema(vendorSchema, {
    validPayload: {
      vendor_name: 'ABC Steel Ltd.',
      email: 'sales@abcsteel.com',
      office_address: '12 Motijheel C/A, Dhaka',
      is_local_shop: false,
      bank_name: 'BRAC Bank PLC',
      branch_name: 'Gulshan',
      account_name: 'ABC Steel Ltd.',
      account_no: '1234567890',
      bank_routing_no: '060261726',
    },
    invalidCases: [
      {
        description: 'empty vendor name',
        payload: { vendor_name: '', is_local_shop: true },
        expectedPath: 'vendor_name',
      },
      {
        description: 'malformed email address',
        payload: { vendor_name: 'Bad Email Co', email: 'not-an-email', is_local_shop: true },
        expectedPath: 'email',
      },
      {
        description: 'full supplier missing office address',
        payload: { vendor_name: 'Full Supplier Missing Bank', is_local_shop: false, office_address: '' },
        expectedPath: 'office_address',
      },
      {
        description: 'full supplier missing routing number',
        payload: {
          vendor_name: 'Full Supplier Missing Routing',
          is_local_shop: false,
          office_address: 'Dhaka',
          bank_name: 'BRAC',
          branch_name: 'Gulshan',
          account_name: 'Test',
          account_no: '123',
          bank_routing_no: '',
        },
        expectedPath: 'bank_routing_no',
      },
    ],
  });

  it('allows local shops without office address or bank details', () => {
    const res = vendorSchema.safeParse({
      vendor_name: 'Rahim Hardware Store',
      is_local_shop: true,
      office_address: '',
      bank_name: '',
      branch_name: '',
      account_name: '',
      account_no: '',
      bank_routing_no: '',
    });
    expect(res.success).toBe(true);
  });

  testZodSchema(assignTypeSchema, {
    validPayload: { vendor_type: 'type-uuid-1' },
    invalidCases: [
      {
        description: 'missing vendor_type',
        payload: { vendor_type: '' },
        expectedPath: 'vendor_type',
      },
    ],
  });

  testZodSchema(capabilityMetaSchema, {
    validPayload: {
      lead_time_days: '5',
      price: '125.500',
      is_preferred: true,
      notes: 'Priority delivery',
    },
    invalidCases: [
      {
        description: 'negative lead time',
        payload: { lead_time_days: '-2', price: '10' },
        expectedPath: 'lead_time_days',
      },
      {
        description: 'negative price',
        payload: { lead_time_days: '2', price: '-5' },
        expectedPath: 'price',
      },
    ],
  });

  describe('System B Filters, Lookups, Tabs & Sub-Action Contracts', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it('wires System B protocol: "lookup" filterLookups.erp_vendor_type in VENDORS_CONFIG', () => {
      expect(VENDORS_CONFIG.filterKeys).toEqual([
        'erp_vendor_type',
        'erp_vendor_local_shop',
        'erp_vendor_origin',
        'is_active',
      ]);
      expect(typeof VENDORS_CONFIG.filterLookups?.erp_vendor_type).toBe('function');
      expect(getDropdownConfig('erp_vendor_type')?.protocol).toBe('lookup');
      expect(getDropdownConfig('erp_vendor_origin')?.queryParamKey).toBe('is_foreign');
      expect(getDropdownConfig('erp_vendor_local_shop')?.queryParamKey).toBe('is_local_shop');
    });

    it('declares detail config sections, KPI stats, and tab configs cleanly', () => {
      expect(VENDORS_DETAIL_CONFIG.guideId).toBe('vendors/detail');
      expect(VENDORS_DETAIL_CONFIG.sections).toHaveLength(2);
      expect(VENDORS_DETAIL_CONFIG.stats({ is_local_shop: false, is_a_foreign_supplier: true })).toHaveLength(4);
      expect(VENDOR_TYPES_TAB_CONFIG.key).toBe('types');
      expect(VENDOR_CAPABILITIES_TAB_CONFIG.key).toBe('capabilities');
    });

    it('fetches companies via authenticated signatory-utils with explicit ?static=true', async () => {
      const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({ companies: [{ id: 'c1', company_name: 'TCL' }] });
      const res = await vendorApi.lookups.companies();
      expect(getSpy).toHaveBeenCalledWith(VENDOR_COMPANIES_UTILS_URL, {
        params: { static: 'true' },
      });
      expect(res.companies).toHaveLength(1);
    });

    it('calls System B items-dropdown and categories-dropdown with explicit is_service and include_ids', async () => {
      const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValue([]);

      await vendorCrudApi.itemsDropdown('co-1', {
        isService: false,
        search: 'cement',
        includeIds: ['item-1', 'item-2'],
      });
      expect(getSpy).toHaveBeenCalledWith(`${VENDORS_BASE_PATH}/items-dropdown/`, {
        params: {
          company_id: 'co-1',
          is_service: 'false',
          search: 'cement',
          include_ids: 'item-1,item-2',
        },
      });

      await vendorCrudApi.categoriesDropdown('co-1', { search: 'steel' });
      expect(getSpy).toHaveBeenCalledWith(`${VENDORS_BASE_PATH}/categories-dropdown/`, {
        params: { company_id: 'co-1', search: 'steel' },
      });
    });

    it('calls assign-type, remove-type, update-capability, and remove-capability with company_id', async () => {
      const postSpy = vi.spyOn(erpHttp, 'post').mockResolvedValue({ ok: true });

      await vendorCrudApi.assignType('v-1', 'co-1', { vendor_type: 't-1', values: { tier: 'A' } });
      expect(postSpy).toHaveBeenCalledWith(
        `${VENDORS_BASE_PATH}/v-1/assign-type/`,
        { vendor_type: 't-1', values: { tier: 'A' } },
        { params: { company_id: 'co-1' } }
      );

      await vendorCrudApi.removeType('v-1', 'co-1', 'assign-1');
      expect(postSpy).toHaveBeenCalledWith(
        `${VENDORS_BASE_PATH}/v-1/remove-type/`,
        { assignment_id: 'assign-1' },
        { params: { company_id: 'co-1' } }
      );

      const capPayload = normalizeCapabilityMetaPayload(
        { id: 'cap-1', capability_type: 'ITEM' },
        { lead_time_days: '7', price: '450.5', is_preferred: true, notes: 'Fast', sync_to_item_supplier: true }
      );
      await vendorCrudApi.updateCapability('v-1', 'co-1', capPayload);
      expect(postSpy).toHaveBeenCalledWith(
        `${VENDORS_BASE_PATH}/v-1/update-capability/`,
        {
          capability_id: 'cap-1',
          capability_type: 'ITEM',
          lead_time_days: 7,
          price: '450.5',
          is_preferred: true,
          notes: 'Fast',
          sync_to_item_supplier: true,
        },
        { params: { company_id: 'co-1' } }
      );

      await vendorCrudApi.removeCapability('v-1', 'co-1', 'cap-1');
      expect(postSpy).toHaveBeenCalledWith(
        `${VENDORS_BASE_PATH}/v-1/remove-capability/`,
        { capability_id: 'cap-1' },
        { params: { company_id: 'co-1' } }
      );
    });

    it('forwards company_id on detail fetch and update via withCompanyScope', async () => {
      const getSpy = vi.spyOn(erpHttp, 'get').mockResolvedValueOnce({ id: 'v-1' });
      const patchSpy = vi.spyOn(erpHttp, 'patch').mockResolvedValueOnce({ id: 'v-1' });

      const scoped = withCompanyScope(vendorCrudApi, 'co-7');
      await scoped.getById('v-1');
      expect(getSpy).toHaveBeenCalledWith(`${VENDORS_BASE_PATH}/v-1/get-vendor/`, {
        params: { company_id: 'co-7' },
      });

      const payload = normalizeVendorPayload({
        vendor_name: 'Scoped Shop',
        is_local_shop: true,
        is_active: true,
      });
      await scoped.update('v-1', payload);
      expect(patchSpy).toHaveBeenCalledWith(
        `${VENDORS_BASE_PATH}/v-1/update-vendor/`,
        payload,
        { params: { company_id: 'co-7' } }
      );
    });
  });

  describe('Phase 2.1 Refactor Contracts (DynamicAttributes, Schema & Config)', () => {
    it('validates dynamic vendor-type attributes for required and populated inputs', async () => {
      const { validateDynamicAttributes } = await import('../components/DynamicAttributesFields');

      expect(validateDynamicAttributes([])).toBeNull();
      expect(
        validateDynamicAttributes([
          {
            typeName: 'Material Supplier',
            attributes: [
              { key: 'iso', label: 'ISO Code', is_required: true },
              { key: 'notes', label: 'Notes', is_required: false },
            ],
            values: { iso: 'ISO-9001' },
          },
        ])
      ).toBeNull();

      expect(
        validateDynamicAttributes([
          {
            typeName: 'Material Supplier',
            attributes: [{ key: 'iso', label: 'ISO Code', is_required: true }],
            values: { iso: '' },
          },
        ])
      ).toBe('"ISO Code" is required for Material Supplier');

      expect(
        validateDynamicAttributes([
          {
            attributes: [{ key: 'certs', label: 'Certificates', is_required: true }],
            values: { certs: [] },
          },
        ])
      ).toBe('"Certificates" is required');
    });

    it('exports CAPABILITY_META_FORM_CONFIG and keeps company optional in vendorSchema', async () => {
      const {
        CAPABILITY_META_FORM_CONFIG,
        VENDOR_FORM_DEFAULTS,
        vendorSchema: importedVendorSchema,
      } = await import('../config/form.config');

      expect(CAPABILITY_META_FORM_CONFIG).toBeDefined();
      expect(Array.isArray(CAPABILITY_META_FORM_CONFIG.fields)).toBe(true);
      expect(CAPABILITY_META_FORM_CONFIG.fields.length).toBeGreaterThan(0);

      expect('company' in VENDOR_FORM_DEFAULTS).toBe(true);

      const parsed = importedVendorSchema.safeParse({
        ...VENDOR_FORM_DEFAULTS,
        company: undefined,
        vendor_name: 'Acme Traders',
        is_local_shop: true,
        is_active: true,
      });
      expect(parsed.success).toBe(true);

      const emptyParsed = importedVendorSchema.safeParse({});
      expect(emptyParsed.success).toBe(false);
      expect(emptyParsed.error.issues.some((issue) => issue.path.includes('company'))).toBe(false);
    });
  });
});
