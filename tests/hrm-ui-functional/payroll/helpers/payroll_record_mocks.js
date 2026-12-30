/**
 * Fake data for the payroll records pages, shaped as `/payroll-records/browse/...` and
 * `/payroll-records/mine/...` answer on staging (Dec 2026).
 */
import { MOCK_BC_COMPANIES } from './payroll_test_base';

export const BROWSE = '/api/service_payroll/payroll-records/browse';
export const MINE = '/api/service_payroll/payroll-records/mine';

export const PERIODS = [{ id: 5, period_name: 'July 2026' }, { id: 4, period_name: 'June 2026' }];
export const RUN = {
  id: 7, run_name: 'July Main', status: 'APPROVED', status_display: 'Approved', is_final: true, company_id: 3,
  pay_period: { id: 5, period_name: 'July 2026', start_date: '2026-07-01', end_date: '2026-07-31', payment_date: '2026-08-05' },
};
export const TOTALS = {
  records: 1, employees: 1, monthly_total: '50000.00', deductions_total: '6000.00', net_payable: '44000.00',
  paid: '4000.00', outstanding: '40000.00', not_final_records: 0, not_final_net: '0.00',
};
export const RECORD = {
  id: 91, employee_id: 'E-1', employee_name: 'Test Person', department: 'Accounts', designation: 'Officer',
  location: 'Head Office', run: RUN, monthly_total: '50000.00', deductions_total: '6000.00', net_payable: '44000.00',
  paid: '4000.00', outstanding: '40000.00', payment_status: 'PARTIAL', payment_date: null, payment_method: null,
  on_hold: false,
};
export const PAYSLIP = {
  record: RECORD, attendance: { working_days: 26, present: 24, absent: 2 }, remarks: '', breakdown: {},
  payments: [{ id: 1, amount: '4000.00', payment_date: '2026-08-01', payment_method: 'CASH', status: 'PAID' }],
  hold: { category: 'Dispute', reason: 'Under review', held_at: '2026-08-02', held_by: null },
};
export const list = (results, extra = {}) => ({
  count: results.length, total_pages: 1, current_page: 1, page_size: 25, next: null, previous: null, results, ...extra,
});

/** Fake the page's addresses. `answers` replaces one by its path after /browse/. Returns what was asked. */
export async function mockRecords(page, answers = {}) {
  const hits = [];
  const table = {
    '': list([RECORD], { totals: TOTALS, subject: {} }),
    'runs/': list([{ ...RUN, locations: ['Head Office'], totals: TOTALS }]),
    'compare/': list([], { subject: { period: RUN.pay_period, earlier: null }, summary: null }),
    '91/': PAYSLIP,
    ...answers,
  };
  await page.route(`**${BROWSE}/**`, async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.split('/browse/')[1] || '';
    const query = Object.fromEntries(url.searchParams);
    hits.push({ method: route.request().method(), path, query });
    let status = 200;
    let body = table[path] ?? {};
    if (path === 'utils/') {
      body = {};
      if (query.company || query.static) body.companies = MOCK_BC_COMPANIES.results || MOCK_BC_COMPANIES;
      if (query.pay_period) body.payperiods = list(table.periods ?? PERIODS);
    }
    if (typeof body === 'number') [status, body] = [body, { error: 'Server error' }];
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  });
  return hits;
}

/** Fake My Payroll. `answers` replaces one by its path after /mine/ ('' is the list). Returns what was asked. */
export async function mockMyPayroll(page, answers = {}) {
  const hits = [];
  const table = { '': list([RECORD], { totals: TOTALS }), '91/': PAYSLIP, ...answers };
  await page.route(`**${MINE}/**`, async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.split('/mine/')[1] || '';
    hits.push({ method: route.request().method(), path, query: Object.fromEntries(url.searchParams) });
    let status = 200;
    let body = table[path] ?? {};
    if (typeof body === 'number') [status, body] = [body, { error: 'Server error' }];
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  });
  return hits;
}
