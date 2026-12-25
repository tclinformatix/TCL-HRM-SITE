import React, { act } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRoot } from 'react-dom/client';
import { FormProvider, useForm } from 'react-hook-form';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useCompanySolver } from '@/core/hooks/useCompanySolver';
import { useCompanySolver as legacyExportedSolver } from '@/hooks/useCompanySolver';
import RHFCompanyField from '@/core/components/form/RHFCompanyField';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// Mock next/navigation
const mockParams = new Map();
const mockReplace = vi.fn();
const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: (key) => (mockParams.has(key) ? mockParams.get(key) : null),
    toString: () =>
      Array.from(mockParams.entries())
        .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
        .join('&'),
  }),
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
  }),
  usePathname: () => '/attendance/attendance-settings',
}));

function TestSolverComponent({ onResolved, ...props }) {
  const solver = useCompanySolver(props);
  onResolved?.(solver);
  return (
    <div data-testid="solver-output">
      <span data-company-id={solver.companyId}>{solver.companyId}</span>
      <span data-count={solver.companies.length}>{solver.companies.length}</span>
    </div>
  );
}

describe('useCompanySolver Hook', () => {
  let container = null;
  let root = null;

  beforeEach(() => {
    vi.clearAllMocks();
    mockParams.clear();
  });

  afterEach(() => {
    if (root) {
      act(() => {
        root.unmount();
      });
      root = null;
    }
    if (container) {
      container.remove();
      container = null;
    }
  });

  it('keeps @/hooks/useCompanySolver as an alias to @/core/hooks/useCompanySolver', () => {
    expect(legacyExportedSolver).toBe(useCompanySolver);
  });

  it('resolves explicit companyId prop as a string without numeric casting', () => {
    let captured = null;
    const html = renderToStaticMarkup(
      <TestSolverComponent
        companyId={105}
        companies={[{ id: 105, name: 'TCL Corp' }]}
        onResolved={(s) => {
          captured = s;
        }}
      />
    );

    expect(html.includes('data-company-id="105"')).toBe(true);
    expect(captured.companyId).toBe('105');
    expect(typeof captured.companyId).toBe('string');
    expect(captured.selectedCompany).toEqual({ id: 105, name: 'TCL Corp' });
  });

  it('auto-selects single company when only 1 company is provided', () => {
    let captured = null;
    const html = renderToStaticMarkup(
      <TestSolverComponent
        companies={[{ id: 42, name: 'Only One Company' }]}
        onResolved={(s) => {
          captured = s;
        }}
      />
    );

    expect(html.includes('data-company-id="42"')).toBe(true);
    expect(captured.companyId).toBe('42');
    expect(captured.selectedCompany).toEqual({ id: 42, name: 'Only One Company' });
  });

  it('does not auto-select when multiple companies are provided without autoSelectFirst', () => {
    let captured = null;
    const html = renderToStaticMarkup(
      <TestSolverComponent
        companies={[
          { id: 1, name: 'Company 1' },
          { id: 2, name: 'Company 2' },
        ]}
        onResolved={(s) => {
          captured = s;
        }}
      />
    );

    expect(html.includes('data-company-id=""')).toBe(true);
    expect(captured.companyId).toBe('');
    expect(captured.selectedCompany).toBeNull();
  });

  it('reads companyId from URL query param when multiple companies exist', () => {
    mockParams.set('company', '2');

    let captured = null;
    const html = renderToStaticMarkup(
      <TestSolverComponent
        companies={[
          { id: 1, name: 'Company 1' },
          { id: 2, name: 'Company 2' },
        ]}
        onResolved={(s) => {
          captured = s;
        }}
      />
    );

    expect(html.includes('data-company-id="2"')).toBe(true);
    expect(captured.companyId).toBe('2');
    expect(captured.selectedCompany).toEqual({ id: 2, name: 'Company 2' });
  });

  it('auto-selects first company and falls back from invalid URL id when autoSelectFirst is true', () => {
    mockParams.set('company', '999');

    let captured = null;
    const html = renderToStaticMarkup(
      <TestSolverComponent
        companies={[
          { id: 10, name: 'First Corp' },
          { id: 20, name: 'Second Corp' },
        ]}
        autoSelectFirst={true}
        onResolved={(s) => {
          captured = s;
        }}
      />
    );

    expect(html.includes('data-company-id="10"')).toBe(true);
    expect(captured.companyId).toBe('10');
    expect(captured.selectedCompany).toEqual({ id: 10, name: 'First Corp' });
  });

  it('hydrates async companies prop, syncs URL, and preserves explicit user changes & clears', () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    let captured = null;
    const multiCompanies = [
      { id: 10, name: 'First Corp' },
      { id: 20, name: 'Second Corp' },
    ];

    // Initial render while utils query is still loading (empty companies)
    act(() => {
      root.render(
        <TestSolverComponent
          companies={[]}
          enabled={false}
          autoSelectFirst={true}
          syncUrl={true}
          onResolved={(s) => {
            captured = s;
          }}
        />
      );
    });
    expect(captured.companyId).toBe('');
    expect(mockReplace).not.toHaveBeenCalled();

    // Companies arrive asynchronously
    act(() => {
      root.render(
        <TestSolverComponent
          companies={multiCompanies}
          enabled={true}
          autoSelectFirst={true}
          syncUrl={true}
          onResolved={(s) => {
            captured = s;
          }}
        />
      );
    });
    expect(captured.companyId).toBe('10');
    expect(mockReplace).toHaveBeenCalledWith('/attendance/attendance-settings?company=10', {
      scroll: false,
    });

    // User switches to company 20
    mockReplace.mockClear();
    act(() => {
      captured.handleCompanyChange('20');
    });
    expect(captured.companyId).toBe('20');
    expect(mockReplace).toHaveBeenCalledWith('/attendance/attendance-settings?company=20', {
      scroll: false,
    });

    // User clears company — must stay cleared and not snap back to first company
    mockReplace.mockClear();
    act(() => {
      captured.handleCompanyChange('');
    });
    expect(captured.companyId).toBe('');
    expect(mockReplace).toHaveBeenCalledWith('/attendance/attendance-settings', {
      scroll: false,
    });
  });

  it('RHFCompanyField re-syncs single company after modal form.reset({ company: "" }) on open', () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    const queryClient = new QueryClient();
    let capturedForm = null;

    function ModalFormHarness() {
      const form = useForm({ defaultValues: { company: '', name: '' } });
      capturedForm = form;
      return (
        <QueryClientProvider client={queryClient}>
          <FormProvider {...form}>
            <RHFCompanyField
              name="company"
              companies={[{ id: 77, name: 'Solo Enterprise' }]}
            />
          </FormProvider>
        </QueryClientProvider>
      );
    }

    act(() => {
      root.render(<ModalFormHarness />);
    });
    expect(capturedForm.getValues('company')).toBe('77');

    // Simulate modal reopening and calling reset(INITIAL_VALUES) with company: ''
    act(() => {
      capturedForm.reset({ company: '', name: '' });
    });
    expect(capturedForm.getValues('company')).toBe('77');
  });

  it('fetches utilsApi only once per enabled cycle even when callers pass an inline arrow function', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    const fetchSpy = vi.fn().mockResolvedValue({
      companies: [{ id: 'c1', name: 'Alpha' }],
    });

    function InlineCallerHarness() {
      const [tick, setTick] = React.useState(0);
      const solver = useCompanySolver({
        utilsApi: () => fetchSpy(),
        autoSelectFirst: true,
        syncUrl: false,
      });
      return (
        <button type="button" onClick={() => setTick((t) => t + 1)}>
          {solver.companyId}:{tick}
        </button>
      );
    }

    await act(async () => {
      root.render(<InlineCallerHarness />);
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Trigger a parent re-render with a fresh inline arrow closure
    await act(async () => {
      container.querySelector('button').click();
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('resolves a pending utilsApi fetch using the latest auto-selection options', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    let resolveFetch;
    const utilsApi = () =>
      new Promise((resolve) => {
        resolveFetch = resolve;
      });

    let captured = null;
    function PendingOptionsHarness({ autoSelectFirst, autoSelectSingle }) {
      const solver = useCompanySolver({
        utilsApi,
        autoSelectFirst,
        autoSelectSingle,
        syncUrl: false,
      });
      captured = solver;
      return <div data-testid="pending-co">{solver.companyId || 'NONE'}</div>;
    }

    await act(async () => {
      root.render(<PendingOptionsHarness autoSelectFirst={true} autoSelectSingle={true} />);
    });
    expect(captured.companyId).toBe('');

    // Disable auto-selection while fetch is still pending
    await act(async () => {
      root.render(<PendingOptionsHarness autoSelectFirst={false} autoSelectSingle={false} />);
    });

    // Now resolve fetch — must NOT auto-select using stale captured options
    await act(async () => {
      resolveFetch({ companies: [{ id: 'c1', name: 'Alpha' }] });
      await new Promise((r) => setTimeout(r, 20));
    });

    expect(captured.companies).toHaveLength(1);
    expect(captured.companyId).toBe('');
  });
});
