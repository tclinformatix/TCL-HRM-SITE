import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const nav = vi.hoisted(() => ({ search: '', push: vi.fn(), replace: vi.fn() }));
const access = vi.hoisted(() => ({ can: {} }));
vi.mock('next/navigation', () => ({
  usePathname: () => '/salary/my-payroll',
  useRouter: () => ({ push: nav.push, replace: nav.replace }),
  useSearchParams: () => new URLSearchParams(nav.search),
}));
vi.mock('@/utils/httpClient', async (importOriginal) => ({
  ...(await importOriginal()),
  http: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));
vi.mock('@/context/useLayoutContext', () => ({ useLayoutContext: () => ({ theme: 'light' }) }));
vi.mock('@/utils/openPdfPreview', () => ({ openPdfPreview: vi.fn() }));
vi.mock('@/core', async (importOriginal) => ({
  ...(await importOriginal()),
  PageTitle: ({ title, actions }) => (
    <header>
      {title}
      {actions}
    </header>
  ),
  ModuleGuard: ({ can, children }) => (can.view ? children : <p>Access denied</p>),
  useFeaturePermissions: () => ({ loading: false, can: access.can }),
}));

import { http } from '@/utils/httpClient';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { resolveExportUrl } from '@/app/api/pdf-preview/pdfPreviewUtils';
import { MENU_ITEMS } from '@/assets/data/menu-items';
import { MY_PAYROLL_CONFIG } from '../config/module.config';
import MyPayrollPage from '../page';

const BASE = '/api/service_payroll/payroll-records/mine';
const record = {
  id: 91,
  employee_id: 'E-1',
  employee_name: 'Test Person',
  department: 'Accounts',
  designation: 'Officer',
  location: 'Head Office',
  run: {
    id: 7,
    run_name: 'July Main',
    status: 'APPROVED',
    status_display: 'Approved',
    is_final: true,
    company_id: 3,
    pay_period: { id: 5, period_name: 'July 2026' },
  },
  monthly_total: '50000.00',
  deductions_total: '6000.00',
  net_payable: '44000.00',
  paid: '0.00',
  outstanding: '44000.00',
  payment_status: 'UNPAID',
  payment_date: null,
  on_hold: true,
};
const payslip = {
  record,
  attendance: { working_days: 26, present: 26 },
  breakdown: { sections: [], totals: {} },
  payments: [],
  hold: { on_hold: true },
};
const listing = (rows) => ({
  count: rows.length,
  total_pages: 1,
  current_page: 1,
  results: rows,
  totals: {
    records: rows.length,
    monthly_total: '50000.00',
    deductions_total: '6000.00',
    net_payable: '44000.00',
    paid: '0.00',
    outstanding: '44000.00',
    not_final_records: 0,
  },
});

let root;
let responses;
const text = () => document.body.textContent;
const button = (label) =>
  [...document.querySelectorAll('button')].find((el) => el.textContent.trim() === label);
const click = (element) =>
  act(async () => element.dispatchEvent(new MouseEvent('click', { bubbles: true })));
const until = (check) =>
  vi.waitFor(async () => {
    await act(async () => {});
    check();
  });

const show = async (search = '') => {
  nav.search = search;
  const host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () =>
    root.render(
      <QueryClientProvider client={client}>
        <MyPayrollPage />
      </QueryClientProvider>
    )
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  access.can = { view: true, export: true };
  responses = { [`${BASE}/`]: listing([record]), [`${BASE}/91/`]: payslip };
  http.get.mockImplementation(async (url) => {
    if (responses[url] instanceof Error) throw responses[url];
    return responses[url];
  });
});
afterEach(async () => {
  await act(async () => root.unmount());
  document.body.innerHTML = '';
});

describe('My Payroll', () => {
  it('lists payslips and totals from the employee’s own endpoint', async () => {
    await show('date_from=2026-07-01&employee_id=E-2');
    await until(() => expect(text()).toContain('July 2026'));
    const [url, { params }] = http.get.mock.calls[0];
    expect(url).toBe(`${BASE}/`);
    expect(params.date_from).toBe('2026-07-01');
    expect(params).not.toHaveProperty('employee_id');
    expect(text()).toContain('৳44,000.00');
    expect(text()).toContain('Payslips');
  });

  it('opens a payslip that is on hold without giving a reason it was not sent', async () => {
    await show();
    await until(() => expect(text()).toContain('July 2026'));
    await click(document.querySelector('tbody tr'));
    await until(() => expect(text()).toContain('This salary is on hold.'));
    expect(http.get.mock.calls.map(([url]) => url)).toContain(`${BASE}/91/`);
    expect(text()).not.toContain('undefined');

    await click(button('Payslip PDF'));
    expect(openPdfPreview).toHaveBeenCalledWith({
      path: '/api/service_payroll/payroll-runs/export-my-payroll-doc/',
      query: { payroll_run_id: 7, file_format: 'pdf' },
    });
  });

  it('sends the filters to the history PDF, through a route the proxy allows', async () => {
    await show('date_from=2026-07-01');
    await until(() => expect(button('History PDF (filtered)')).toBeTruthy());
    await click(button('History PDF (filtered)'));
    const { path, query } = openPdfPreview.mock.calls[0][0];
    expect(query).toEqual({ date_from: '2026-07-01' });
    expect(resolveExportUrl({ path, query: 'date_from=2026-07-01' })).toContain(`${BASE}/reports/`);
  });

  it('offers no files without the export permission', async () => {
    access.can = { view: true, export: false };
    await show();
    await until(() => expect(text()).toContain('July 2026'));
    expect(button('History PDF')).toBeUndefined();
  });

  it('says why when there is nothing to show', async () => {
    responses[`${BASE}/`] = listing([]);
    await show();
    await until(() => expect(text()).toContain('once your payroll is approved'));
    await act(async () => root.unmount());
    responses[`${BASE}/`] = Object.assign(new Error('Your login is not linked to an employee.'), {
      status: 404,
    });
    await show();
    await until(() => expect(text()).toContain('not linked to an employee'));
  });

  it('is in the Salary Advance menu', () => {
    const group = MENU_ITEMS.find((item) => item.key === 'salary-advance');
    expect(group.children.map((item) => item.url)).toContain(MY_PAYROLL_CONFIG.basePath);
  });
});
