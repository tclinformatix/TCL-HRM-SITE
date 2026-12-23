import React, { act } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot } from 'react-dom/client';
import { FormProvider, useForm } from 'react-hook-form';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  DROPDOWN_REGISTRY,
  parseDropdownOptions,
  useDropdownSource,
  CrudFilterPanel,
  RHFCompanyField,
} from '@/core';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const mockSearchParams = new URLSearchParams();
const mockRouter = {
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
};

vi.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
  usePathname: () => '/inventory-management/item',
  useSearchParams: () => mockSearchParams,
}));

describe('ERP Company Label & Payload Parsing (DROPDOWN_REGISTRY & parseDropdownOptions)', () => {
  it('DROPDOWN_REGISTRY.company renders ERP company_name, HRM name, and System B label', () => {
    const erpRes = {
      companies: [
        { id: 'uuid-1', company_name: 'Nexora Textiles Ltd.' },
        { id: 'uuid-2', name: 'HRM Legacy Corp' },
        { id: 'uuid-3', label: 'Vendor Lookup Co' },
      ],
    };

    const options = parseDropdownOptions(erpRes, DROPDOWN_REGISTRY.company);
    expect(options.map((o) => ({ value: o.value, label: o.label }))).toEqual([
      { value: 'uuid-1', label: 'Nexora Textiles Ltd.' },
      { value: 'uuid-2', label: 'HRM Legacy Corp' },
      { value: 'uuid-3', label: 'Vendor Lookup Co' },
    ]);
  });

  it('parseDropdownOptions unwraps 2D company arrays without breaking 2-tuple Django choices', () => {
    const legacy2D = { companies: [[{ id: 'u1', company_name: 'Nested Co' }]] };
    expect(parseDropdownOptions(legacy2D, DROPDOWN_REGISTRY.company)[0].label).toBe('Nested Co');

    const djangoTuples = {
      status: [
        ['DRAFT', 'Draft'],
        ['POSTED', 'Posted'],
      ],
    };
    const parsedTuples = parseDropdownOptions(djangoTuples, { responseKey: 'status' });
    expect(parsedTuples.map((o) => ({ value: o.value, label: o.label }))).toEqual([
      { value: 'DRAFT', label: 'Draft' },
      { value: 'POSTED', label: 'Posted' },
    ]);
  });

  it('parseDropdownOptions unwraps System B { data: [...] } dropdown payloads and pk fallback', () => {
    const dropdownRes = {
      data: [
        { id: 'g1', name: 'Retail' },
        { pk: 'g2', name: 'Wholesale' },
      ],
    };
    const options = parseDropdownOptions(dropdownRes, {});
    expect(options.map((o) => ({ value: o.value, label: o.label }))).toEqual([
      { value: 'g1', label: 'Retail' },
      { value: 'g2', label: 'Wholesale' },
    ]);
  });

  it('CrudFilterPanel renders ERP company_name (does NOT hardcode labelKey="name")', () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const html = renderToStaticMarkup(
      <QueryClientProvider client={queryClient}>
        <CrudFilterPanel
          config={{ filterKeys: [] }}
          company="uuid-1"
          companyOptions={[
            { id: 'uuid-1', company_name: 'Nexora Spinning Mills' },
            { id: 'uuid-2', company_name: 'Nexora Garments' },
          ]}
          totalFilterCount={1}
          defaultCollapsed={false}
        />
      </QueryClientProvider>
    );

    expect(html).toContain('Nexora Spinning Mills');
    expect(html).not.toContain('>uuid-1<');
  });

  it('RHFCompanyField edit banner displays record.company_details.company_name when multiple companies exist', () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function EditHarness() {
      const form = useForm({ defaultValues: { company: 'uuid-1' } });
      return (
        <QueryClientProvider client={queryClient}>
          <FormProvider {...form}>
            <RHFCompanyField
              isEdit
              record={{
                id: 'item-1',
                company: 'uuid-1',
                company_details: { id: 'uuid-1', company_name: 'Nexora ERP Industries' },
              }}
              companies={[
                { id: 'uuid-1', company_name: 'Nexora ERP Industries' },
                { id: 'uuid-2', company_name: 'Second Co' },
              ]}
            />
          </FormProvider>
        </QueryClientProvider>
      );
    }

    const html = renderToStaticMarkup(<EditHarness />);
    expect(html).toContain('Nexora ERP Industries');
  });

  it('construction dropdown labelKey formatters omit trailing or leading separators when code or title is empty', () => {
    expect(
      parseDropdownOptions(
        {
          contract: [
            { id: 'c1', contract_no: 'CON-001', title: 'Tower A' },
            { id: 'c2', contract_no: 'CON-002', title: '' },
            { id: 'c3', contract_no: 'CON-003', title: '   ' },
            { id: 'c4', contract_no: '', title: 'Only Title' },
          ],
        },
        DROPDOWN_REGISTRY.contract
      ).map((o) => o.label)
    ).toEqual(['CON-001 — Tower A', 'CON-002', 'CON-003', 'Only Title']);

    expect(
      parseDropdownOptions(
        {
          scope_change_request: [
            { id: 's1', cr_number: 'CR-001', title: 'Facade' },
            { id: 's2', cr_number: 'CR-002', title: '' },
            { id: 's3', cr_number: 'CR-003', title: null },
            { id: 's4', cr_number: '', title: 'Only CR Title' },
          ],
        },
        DROPDOWN_REGISTRY.scope_change_request
      ).map((o) => o.label)
    ).toEqual(['CR-001 — Facade', 'CR-002', 'CR-003', 'Only CR Title']);

    expect(
      parseDropdownOptions(
        {
          subcontractor_package: [
            { id: 'p1', package_no: 'PKG-001', title: 'MEP' },
            { id: 'p2', package_no: 'PKG-002', title: '' },
            { id: 'p3', package_no: '', title: 'Civil' },
          ],
        },
        DROPDOWN_REGISTRY.subcontractor_package
      ).map((o) => o.label)
    ).toEqual(['PKG-001 — MEP', 'PKG-002', 'Civil']);

    expect(
      parseDropdownOptions(
        {
          schedule_task: [
            { id: 't1', wbs_code: '1.1', task_name: 'Excavation' },
            { id: 't2', wbs_code: '1.2', task_name: '' },
            { id: 't3', wbs_code: '', task_name: 'Mobilization' },
          ],
        },
        DROPDOWN_REGISTRY.schedule_task
      ).map((o) => o.label)
    ).toEqual(['1.1 - Excavation', '1.2', 'Mobilization']);
  });
});

describe('useDropdownSource: MetadataBuilder Overrides & System B Lookup Protocol', () => {
  let container;
  let root;

  beforeEach(() => {
    vi.clearAllMocks();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    if (root) {
      act(() => root.unmount());
      root = null;
    }
    if (container) {
      container.remove();
      container = null;
    }
  });

  it('supports MetadataBuilder plural apiKey/responseKey, smart <key>_page, valueKey="pk", companyParamKey="project", and extraParams', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const utilsApi = vi.fn().mockResolvedValue({
      categories: {
        count: 25,
        next: 'http://erp.test/api/asset-management/utils/asset-sub-category-approval-level/utils/?categories=true&categories_page=2',
        results: [{ pk: 'cat-1', name: 'Heavy Machinery' }],
      },
    });

    let captured = null;
    function Harness() {
      captured = useDropdownSource('asset_approval_category', {
        utilsApi,
        companyId: 'PM-PRJ-01',
        companyParamKey: 'project',
        apiKey: 'categories',
        responseKey: 'categories',
        valueKey: 'pk',
        labelKey: 'name',
        requiresCompany: true,
        extraParams: { scope: 'active' },
      });
      return <div>{captured.options.length}</div>;
    }

    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <Harness />
        </QueryClientProvider>
      );
    });

    for (let i = 0; i < 10 && captured?.options?.length === 0; i += 1) {
      await act(async () => {
        await new Promise((r) => setTimeout(r, 15));
      });
    }

    expect(utilsApi).toHaveBeenCalledWith({
      categories: 'true',
      project: 'PM-PRJ-01',
      scope: 'active',
    });
    expect(captured.options).toEqual([
      { value: 'cat-1', label: 'Heavy Machinery', raw: { pk: 'cat-1', name: 'Heavy Machinery' } },
    ]);
    expect(captured.hasMore).toBe(true);

    // Fetch page 2 with search: must send categories_page=2 (NOT categoriess_page!) & categories_search
    utilsApi.mockResolvedValueOnce({
      categories: {
        count: 25,
        next: null,
        results: [{ pk: 'cat-2', name: 'Vehicles' }],
      },
    });

    const page2 = await captured.fetchOptions('Veh', 2, null);
    expect(utilsApi).toHaveBeenLastCalledWith({
      categories: 'true',
      project: 'PM-PRJ-01',
      scope: 'active',
      categories_search: 'Veh',
      categories_page: 2,
    });
    expect(page2.results[0]).toMatchObject({ value: 'cat-2', label: 'Vehicles' });
    expect(page2.hasMore).toBe(false);
  });

  it('supports System B protocol: "lookup" with lookupFn (no ?static=true or entity boolean flag)', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const lookupFn = vi.fn().mockResolvedValue({
      results: [
        { id: 'sup-1', label: 'ABC Traders' },
        { id: 'sup-2', label: 'XYZ Supplies' },
      ],
      next: 'http://erp.test/api/accounting/payment/lookups/suppliers/?page=2',
      count: 30,
    });

    let captured = null;
    function Harness() {
      captured = useDropdownSource('erp_supplier', {
        protocol: 'lookup',
        lookupFn,
        companyId: 'co-uuid-1',
        requiresCompany: true,
        dependencies: { status: 'ACTIVE' },
      });
      return <div>{captured.options.length}</div>;
    }

    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <Harness />
        </QueryClientProvider>
      );
    });

    for (let i = 0; i < 10 && captured?.options?.length === 0; i += 1) {
      await act(async () => {
        await new Promise((r) => setTimeout(r, 15));
      });
    }

    expect(lookupFn).toHaveBeenCalledWith({
      company_id: 'co-uuid-1',
      status: 'ACTIVE',
    });
    expect(captured.options.map((o) => ({ value: o.value, label: o.label }))).toEqual([
      { value: 'sup-1', label: 'ABC Traders' },
      { value: 'sup-2', label: 'XYZ Supplies' },
    ]);
    expect(captured.hasMore).toBe(true);

    lookupFn.mockResolvedValueOnce({
      results: [{ id: 'sup-3', label: 'ABC Cement' }],
      next: null,
      count: 1,
    });

    const searched = await captured.fetchOptions('Cement', 1, null);
    expect(lookupFn).toHaveBeenLastCalledWith({
      company_id: 'co-uuid-1',
      status: 'ACTIVE',
      search: 'Cement',
      page: 1,
    });
    expect(searched.results[0]).toMatchObject({ value: 'sup-3', label: 'ABC Cement' });
    expect(searched.hasMore).toBe(false);
  });
});
