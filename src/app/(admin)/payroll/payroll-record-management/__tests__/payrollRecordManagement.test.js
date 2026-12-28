import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const nav = vi.hoisted(() => ({ search: '', push: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({
  usePathname: () => '/payroll/payroll-record-management',
  useRouter: () => ({ push: nav.push, replace: nav.replace }),
  useSearchParams: () => new URLSearchParams(nav.search),
}));
vi.mock('@/utils/httpClient', async (importOriginal) => ({
  ...(await importOriginal()),
  http: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));
vi.mock('@/utils/secureTokenManager', async (importOriginal) => ({
  ...(await importOriginal()),
  authenticatedFetch: vi.fn(),
}));
vi.mock('@/utils/openPdfPreview', () => ({ openPdfPreview: vi.fn() }));
vi.mock('@/context/useLayoutContext', () => ({ useLayoutContext: () => ({ theme: 'light' }) }));
vi.mock('@/hooks/usePayrollDisbursementPermissions', () => ({
  default: () => ({ can: { markAsPay: true } }),
}));

import { http } from '@/utils/httpClient';
import { authenticatedFetch } from '@/utils/secureTokenManager';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { resolveExportUrl } from '@/app/api/pdf-preview/pdfPreviewUtils';
import { compareLink, recordLink } from '@/components/dashboard/workspace/payroll/payrollLinks';
import { PAYROLL_RECORD_MANAGEMENT_CONFIG } from '../config/module.config';
import { COMPANY_SCOPED_PARAMS, PAYROLL_RECORD_TABS } from '../config/tabs.config';
import ComparePeriodsTab from '../tabs/ComparePeriodsTab';
import EmployeeHistoryTab from '../tabs/EmployeeHistoryTab';
import PayPeriodTab from '../tabs/PayPeriodTab';
import PayrollRunTab from '../tabs/PayrollRunTab';
import { canDisburse, disburseLink } from '../utils/disburse';
import { payrollRecordApi, recordReports } from '../utils/payrollRecordApi';

const BROWSE = '/api/service_payroll/payroll-records/browse';

const run = (overrides = {}) => ({
  id: 7,
  run_name: 'July Main',
  status: 'APPROVED',
  status_display: 'Approved',
  is_final: true,
  company_id: 3,
  pay_period: {
    id: 5,
    period_name: 'July 2026',
    start_date: '2026-07-01',
    end_date: '2026-07-31',
    payment_date: '2026-08-05',
  },
  ...overrides,
});
const totals = {
  records: 1,
  employees: 1,
  monthly_total: '50000.00',
  deductions_total: '6000.00',
  net_payable: '44000.00',
  paid: '4000.00',
  outstanding: '40000.00',
  not_final_records: 0,
  not_final_net: '0.00',
};
const record = (overrides = {}) => ({
  id: 91,
  employee_id: 'E-1',
  employee_name: 'Test Person',
  department: 'Accounts',
  designation: 'Officer',
  location: 'Head Office',
  run: run(),
  monthly_total: '50000.00',
  deductions_total: '6000.00',
  net_payable: '44000.00',
  paid: '4000.00',
  outstanding: '40000.00',
  payment_status: 'PARTIAL',
  payment_date: null,
  payment_method: null,
  on_hold: false,
  ...overrides,
});
const page = (results, extra = {}) => ({
  count: results.length,
  total_pages: 1,
  current_page: 1,
  page_size: 25,
  next: null,
  previous: null,
  results,
  ...extra,
});

let responses;
const respond = () => {
  http.get.mockImplementation(async (url, { params = {} } = {}) => {
    if (url === `${BROWSE}/utils/`) {
      return params.pay_period
        ? { payperiods: page([{ id: 5, period_name: 'July 2026' }, { id: 4, period_name: 'June 2026' }]) }
        : {};
    }
    const answer = responses[url];
    if (answer instanceof Error) throw answer;
    return answer ?? {};
  });
};
const calls = (url) => http.get.mock.calls.filter(([called]) => called === url);

let root;
const text = () => document.body.textContent;
const button = (label) =>
  [...document.querySelectorAll('button')].find((el) => el.textContent.trim() === label);
const until = (check) =>
  vi.waitFor(async () => {
    await act(async () => {});
    check();
  });
const click = (element) =>
  act(async () => element.dispatchEvent(new MouseEvent('click', { bubbles: true })));

const show = async (Tab, { search = '', can = { view: true, export: true } } = {}) => {
  nav.search = search;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
  await act(async () =>
    root.render(
      <QueryClientProvider client={client}>
        <Tab companyId="3" can={can} navigateTab={vi.fn()} />
      </QueryClientProvider>
    )
  );
};
const cleanup = async () => {
  await act(async () => root?.unmount());
  root = null;
  document.body.innerHTML = '';
};

beforeEach(() => {
  vi.clearAllMocks();
  responses = {
    [`${BROWSE}/`]: page([record()], { totals, subject: {} }),
    [`${BROWSE}/runs/`]: page([{ ...run(), locations: ['Head Office'], totals }]),
  };
  respond();
});
afterEach(cleanup);

describe('Payroll Records configuration', () => {
  it('gates every tab on the page’s own view permission', () => {
    expect(PAYROLL_RECORD_MANAGEMENT_CONFIG.featureName).toBe('payroll-record-management');
    expect(PAYROLL_RECORD_TABS.map((tab) => tab.key)).toEqual(['period', 'run', 'employee', 'compare']);
    PAYROLL_RECORD_TABS.forEach((tab) => {
      expect(tab.feature).toBe('payroll-record-management');
      expect(tab.permission).toBe('view');
    });
  });

  it('drops every choice made inside a company when the company changes', () => {
    expect(COMPANY_SCOPED_PARAMS).toEqual(
      expect.arrayContaining(['pay_period_id', 'payroll_run_id', 'employee_id', 'location_id', 'page'])
    );
  });

  it('lets the PDF proxy reach the page’s reports', () => {
    const path = recordReports.reportPdfPath('payroll-employee-history');
    expect(path).toBe('/api/service_payroll/payroll-records/reports/payroll-employee-history/pdf/');
    expect(resolveExportUrl({ path, query: 'company_id=3' })).toContain(`${path}?company_id=3`);
  });

  it('is opened by the payroll dashboard on the period it names', () => {
    expect(recordLink({ payPeriod: 5, company: 3 })).toBe(
      '/payroll/payroll-record-management?pay_period_id=5&company=3'
    );
    expect(compareLink({ payPeriod: 5, comparePeriod: 4, company: 3 })).toBe(
      '/payroll/payroll-record-management?tab=compare&pay_period_id=5&compare_period_id=4&company=3'
    );
  });
});

describe('payrollRecordApi', () => {
  it('asks for companies when the company picker asks for static options', async () => {
    await payrollRecordApi.getUtils({ static: 'true' });
    expect(http.get).toHaveBeenCalledWith(`${BROWSE}/utils/`, { params: { company: 'true' } });
  });

  it.each([
    [{ employeeId: 'E-1' }, 'company=3&payroll_run_id=7&employee_id=E-1'],
    [{}, 'company=3&payroll_run_id=7'],
  ])('sends the company and run with payslips %o', (extra, query) => {
    const result = payrollRecordApi.openPayslips({ companyId: '3', run: run(), ...extra });
    expect(openPdfPreview).toHaveBeenLastCalledWith({
      path: '/api/service_payroll/payroll-runs/export-payroll-batch-doc/',
      query,
    });
    expect(result).toEqual({ opened: true });
  });
});

describe('disbursing', () => {
  it('is offered for approved runs only, and names the run’s company', () => {
    expect(canDisburse(run(), true)).toBe(true);
    expect(canDisburse(run({ status: 'FINALIZED' }), true)).toBe(false);
    expect(canDisburse(run(), false)).toBe(false);
    expect(disburseLink(run())).toBe('/payroll/payroll-disbursement/7?company_id=3');
  });
});

describe('By Pay Period', () => {
  it('opens on the newest period and totals every match', async () => {
    await show(PayPeriodTab);
    await until(() => expect(text()).toContain('Test Person'));
    expect(calls(`${BROWSE}/`)[0][1].params).toMatchObject({ company_id: '3', pay_period_id: '5' });
    expect(text()).toContain('৳44,000.00');
    expect(text()).not.toContain('Not final');
  });

  it('says how much is not final', async () => {
    responses[`${BROWSE}/`] = page([record({ run: run({ status: 'CALCULATED', is_final: false }) })], {
      totals: { ...totals, not_final_records: 1, not_final_net: '44000.00' },
      subject: {},
    });
    await show(PayPeriodTab);
    await until(() => expect(text()).toContain('Not final yet'));
    await cleanup();
    responses[`${BROWSE}/`].totals = {
      ...totals,
      records: 3,
      not_final_records: 1,
      not_final_net: '44000.00',
    };
    await show(PayPeriodTab);
    await until(() => expect(text()).toContain('৳44,000.00 not final'));
  });

  it('says why pay is unusual, and shows only those from the totals', async () => {
    responses[`${BROWSE}/`] = page(
      [
        record({
          net_payable: '18000.00',
          flags: ['LARGE_CHANGE'],
          earlier: {
            period_name: 'June 2026',
            net: '30000.00',
            period_net: '18000.00',
            change_percent: -40,
          },
        }),
      ],
      { totals, subject: {}, flags: { ANY: 1, LARGE_CHANGE: 1 } }
    );
    await show(PayPeriodTab);
    await until(() => expect(text()).toContain('Down 40%'));
    expect(text()).toContain('June 2026: ৳30,000.00, now ৳18,000.00');
    const cell = [...document.querySelectorAll('[role="button"]')].find((el) =>
      el.textContent.includes('1 with unusual pay')
    );
    await click(cell);
    expect(nav.replace.mock.calls.at(-1)[0]).toContain('flag=ANY');
  });

  it('offers downloads only with the export permission', async () => {
    await show(PayPeriodTab, { can: { view: true, export: false } });
    await until(() => expect(text()).toContain('Test Person'));
    expect(button('Download')).toBeUndefined();
    await cleanup();
    await show(PayPeriodTab);
    await until(() => expect(button('Download')).toBeTruthy());
  });

  it('says so when no period has records', async () => {
    http.get.mockResolvedValue({ payperiods: page([]) });
    await show(PayPeriodTab);
    await until(() => expect(text()).toContain('No payroll records yet'));
    expect(calls(`${BROWSE}/`)).toHaveLength(0);
  });
});

describe('By Payroll Run', () => {
  it('lists runs, then opens one in the same tab', async () => {
    await show(PayrollRunTab);
    await until(() => expect(text()).toContain('July Main'));
    await click(document.querySelector('tbody tr.entity-list-row'));
    expect(nav.push.mock.calls[0][0]).toContain('payroll_run_id=7');
    expect(calls(`${BROWSE}/`)).toHaveLength(0);
  });

  it('shows one run with its own documents', async () => {
    responses[`${BROWSE}/`] = page([record()], { totals, subject: { run: run() } });
    await show(PayrollRunTab, { search: 'payroll_run_id=7' });
    await until(() => expect(document.querySelector('h5')?.textContent).toBe('July Main'));
    expect(calls(`${BROWSE}/`)[0][1].params).toMatchObject({ payroll_run_id: '7' });
    await click(button('Download'));
    await until(() => expect(text()).toContain('Payroll sheet (Excel)'));
    expect(text()).toContain('All payslips (PDF)');
  });

  it('downloads what the filters and search leave', async () => {
    responses[`${BROWSE}/`] = page([record()], { totals, subject: { run: run() } });
    authenticatedFetch.mockImplementation(async () => ({
      ok: true,
      status: 202,
      json: async () => ({ detail: 'Queued' }),
    }));
    await show(PayrollRunTab, {
      search: 'payroll_run_id=7&location_id=2&payment_status=UNPAID&search=rahim',
    });
    await until(() => expect(button('Download')).toBeTruthy());
    const item = (label) =>
      [...document.querySelectorAll('.dropdown-item')].find((el) => el.textContent.includes(label));

    const requests = {
      'Payroll register (Excel)': authenticatedFetch,
      'Payroll sheet (Excel)': authenticatedFetch,
      'Payroll sheet (PDF)': openPdfPreview,
      'All payslips (PDF)': openPdfPreview,
    };
    for (const [label, request] of Object.entries(requests)) {
      request.mockClear();
      if (!item(label)) await click(button('Download'));
      await until(() => expect(item(label)?.textContent).toContain('Only the records your filters show'));
      await click(item(label));
      await until(() => expect(request).toHaveBeenCalled());
      const [sent] = request.mock.calls[0];
      const { searchParams } = new URL(sent.path ? `${sent.path}?${sent.query}` : sent, 'http://host');
      expect(Object.fromEntries(searchParams)).toMatchObject({
        location_id: '2',
        payment_status: 'UNPAID',
        search: 'rahim',
      });
    }
  });

  it('reports a run the reader may not see and still offers the way back', async () => {
    responses[`${BROWSE}/`] = Object.assign(new Error('Payroll run not found.'), { status: 404 });
    await show(PayrollRunTab, { search: 'payroll_run_id=99' });
    await until(() => expect(text()).toContain('Payroll run not found.'));
    expect(button('All payroll runs')).toBeTruthy();
  });
});

describe('Compare Periods', () => {
  const subject = {
    period: { id: 5, period_name: 'July 2026' },
    earlier: { id: 4, period_name: 'June 2026' },
  };
  const summary = {
    employees_now: 2,
    employees_then: 2,
    net_now: '70000.00',
    net_then: '80000.00',
    change: '-10000.00',
    groups: {
      THIS_ONLY: { count: 1, change: '20000.00' },
      EARLIER_ONLY: { count: 1, change: '-24000.00' },
      CHANGED: { count: 1, change: '-6000.00' },
      SAME: { count: 0, change: '0.00' },
    },
  };
  const row = {
    id: 'E-1',
    employee_id: 'E-1',
    employee_name: 'Test Person',
    group: 'CHANGED',
    movement: null,
    net: '44000.00',
    earlier_net: '50000.00',
    change: '-6000.00',
    change_percent: -12,
    monthly_change: '0.00',
    deductions_change: '6000.00',
  };

  it('compares the newest period with the one the server picks', async () => {
    responses[`${BROWSE}/compare/`] = page(
      [row, { ...row, id: 'E-2', employee_id: 'E-2', group: 'THIS_ONLY', movement: 'JOINED' }],
      { subject, summary }
    );
    await show(ComparePeriodsTab);
    await until(() => expect(text()).toContain('Test Person'));
    const { params } = calls(`${BROWSE}/compare/`)[0][1];
    expect(params.pay_period_id).toBe('5');
    expect(params.compare_period_id).toBeUndefined();
    expect(text()).toContain('−৳6,000.00');
    expect(text()).toContain('-12%');
    expect(text()).toContain('Joined');
    // The two sides of the change, and the file asked for by the periods on screen.
    expect(text()).toContain('−৳10,000.00');
    authenticatedFetch.mockResolvedValue({ ok: false, status: 500, json: async () => ({}) });
    await click(button('Download'));
    const excel = () =>
      [...document.querySelectorAll('.dropdown-item')].find((el) =>
        el.textContent.includes('Comparison (Excel)')
      );
    await until(() => expect(excel()).toBeTruthy());
    expect(excel().textContent).not.toContain('Only the records');
    await click(excel());
    await until(() => expect(authenticatedFetch).toHaveBeenCalled());
    const url = new URL(authenticatedFetch.mock.calls[0][0], 'http://host');
    expect(url.pathname).toContain('/payroll-records/reports/payroll-comparison/excel/');
    expect(url.searchParams.get('pay_period_id')).toBe('5');
    expect(url.searchParams.get('compare_period_id')).toBe('4');
  });

  it('says so when there is nothing earlier', async () => {
    responses[`${BROWSE}/compare/`] = page([], {
      subject: { ...subject, earlier: null },
      summary: null,
    });
    await show(ComparePeriodsTab);
    await until(() => expect(text()).toContain('Nothing earlier to compare with'));
    expect(button('Download')).toBeUndefined();
  });
});

describe('Payslip', () => {
  it('opens from a row with its payments and hold', async () => {
    responses[`${BROWSE}/91/`] = {
      record: record(),
      attendance: { working_days: 26, present: 24, absent: 2 },
      remarks: '',
      breakdown: {},
      payments: [
        { id: 1, amount: '4000.00', payment_date: '2026-08-01', payment_method: 'CASH', status: 'PAID' },
      ],
      hold: { category: 'Dispute', reason: 'Under review', held_at: '2026-08-02', held_by: null },
    };
    await show(PayPeriodTab);
    await until(() => expect(text()).toContain('Test Person'));
    await click(document.querySelector('tbody tr.entity-list-row'));
    await until(() => expect(text()).toContain('On hold: Dispute.'));
    expect(text()).toContain('৳4,000.00');
    expect(button('Payslip PDF')).toBeTruthy();
  });
});

describe('By Employee', () => {
  const employee = { employee_id: 'E-1', name: 'Test Person', status: 'ACTIVE' };
  const history = () => page([record()], { totals, subject: { employee } });
  const card = () => document.querySelector('[data-testid="forecast-card"]').textContent;

  it('asks for an employee first', async () => {
    await show(EmployeeHistoryTab);
    expect(text()).toContain('Choose an employee');
    expect(calls(`${BROWSE}/`)).toHaveLength(0);
    expect(calls(`${BROWSE}/forecast/`)).toHaveLength(0);
  });

  it('keeps the estimate out of the totals and words it for HR', async () => {
    responses[`${BROWSE}/`] = history();
    responses[`${BROWSE}/forecast/`] = {
      scenario: 'NORMAL',
      has_forecast: true,
      net: '99999.00',
      gross_pay: '100000.00',
      total_deductions: '1.00',
      pay_period: { name: 'August 2026' },
      assumptions: [{ code: 'FUTURE_DAYS_PRESENT', message: 'Remaining days are assumed worked.' }],
      warnings: [{ code: 'IN_CALCULATED_RUN', message: 'Your payroll is already calculated' }],
      breakdown: {},
    };
    await show(EmployeeHistoryTab, { search: 'employee_id=E-1' });
    await until(() => {
      expect(text()).toContain('July 2026');
      expect(card()).toContain('৳99,999.00');
    });
    expect(card()).toContain('Estimate');
    expect(card()).toContain('Remaining days are assumed worked.');
    expect(card()).not.toContain('Your payroll');
    expect(text().split('৳99,999.00')).toHaveLength(2);
  });

  it('shows the history even when the estimate fails', async () => {
    responses[`${BROWSE}/`] = history();
    responses[`${BROWSE}/forecast/`] = new Error('boom');
    await show(EmployeeHistoryTab, { search: 'employee_id=E-1' });
    await until(() => {
      expect(text()).toContain('July 2026');
      expect(card()).toContain('estimate could not be loaded');
    });
  });

  it('gives its own reason when there is nothing to estimate', async () => {
    responses[`${BROWSE}/`] = history();
    responses[`${BROWSE}/forecast/`] = {
      scenario: 'BLOCKED',
      has_forecast: false,
      reason: 'Your salary is on hold',
    };
    await show(EmployeeHistoryTab, { search: 'employee_id=E-1' });
    await until(() => expect(card()).toContain('nothing to estimate'));
    expect(card()).not.toContain('Your salary');
  });
});
