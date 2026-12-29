// @vitest-environment jsdom
import React, { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http } from '@/utils/httpClient';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const ROUTER = { push: vi.fn(), replace: vi.fn(), back: vi.fn() };
const PARAMS = { id: '7' };
const SEARCH = new URLSearchParams('company=5');
let granted = {};

vi.mock('next/navigation', () => ({
  useRouter: () => ROUTER,
  usePathname: () => '/loan/loan-repayments',
  useParams: () => PARAMS,
  useSearchParams: () => SEARCH,
}));
vi.mock('@/context/NavigationHistoryContext', () => ({
  useNavigationHistory: () => ({ goBack: vi.fn(), canGoBack: false, history: [] }),
}));
vi.mock('@/context/PermissionsStore', () => ({
  useFeaturePermissions: () => ({ loading: false, can: granted }),
  usePermissionStore: () => ({
    isLoading: false,
    hasPermission: (_feature, action) => Boolean(granted[action]),
    getFeaturePermissions: () => granted,
  }),
}));
vi.mock('@/components/wrappers/IconifyIcon', () => ({ default: () => <span /> }));
vi.mock('@/components/ui/PageTitle', () => ({ default: ({ title }) => <h1>{title}</h1> }));

import { LOAN_SETTLEMENT_CONFIG, MY_LOAN_SETTLEMENT_CONFIG } from '../config/module.config';
import SettlementDetails from '../components/SettlementDetails';
import SettleLoanButton from '../components/SettleLoanButton';
import OpenLoansTab from '../tabs/OpenLoansTab';
import RepaymentsTab from '../tabs/RepaymentsTab';
import SettlementsTab from '../tabs/SettlementsTab';
import { loanSettlementApi, myLoanSettlementApi } from '../utils/loanRepaymentApi';

const EVERYTHING = Object.fromEntries(
  ['view', 'create', 'update', 'delete', 'submit', 'receive', 'void', 'export'].map((a) => [a, true])
);

const PEOPLE = { employee_full_name: 'Alice Rahman', employee_id: 'EMP-101', company_id: 5 };

const QUOTE = {
  loan_id: 12,
  date: '2026-12-27',
  settlement_type: 'FULL',
  interest_method: 'ACCRUED',
  interest_enabled: false,
  principal_outstanding: '60000.00',
  overdue_interest: '0.00',
  extra_interest: '0.00',
  interest_due: '0.00',
  payoff: '60000.00',
  receivable: '40000.00',
  full_payoff: '60000.00',
  arrears: '0.00',
  installment_amount: '5000.00',
  can_settle: true,
  undisbursed: '0.00',
  open_settlement_id: null,
};

const SETTLEMENT = {
  ...PEOPLE,
  id: 7,
  loan: 12,
  loan_type_name: 'Personal Loan',
  status: 'PARTIALLY_RECEIVED',
  status_label: 'Partially Received',
  settlement_type: 'FULL',
  settlement_type_label: 'Settle in full',
  settlement_date: '2026-12-27',
  amount: '60000.00',
  amount_received: '20000.00',
  interest_received: '0.00',
  loan_balance: '40000.00',
  loan_details: { loan_type_name: 'Personal Loan', status_label: 'Active' },
  quote: QUOTE,
  can_edit: false,
  can_cancel: false,
  can_receive: true,
  can_close_short: true,
  attachments: [{ id: 1, original_filename: 'slip.pdf', file_size: 10 }],
  receipts: [
    {
      id: 9,
      amount: '20000.00',
      principal_amount: '20000.00',
      interest_amount: '0.00',
      receipt_date: '2026-12-20',
      payment_method_label: 'Bank',
      status: 'RECEIVED',
      status_label: 'Received',
      can_void: true,
      voucher: null,
    },
  ],
};

const SUMMARY = {
  repayments: { count: 1, amount: '5000.00', principal: '5000.00', interest: '0.00' },
  by_source: [{ source: 'PAYROLL', label: 'Payroll', count: 1, amount: '5000.00' }],
  open_loans: { count: 1, outstanding: '40000.00' },
  settlements: {
    by_status: { DRAFT: 1 },
    pending_approval: 2,
    awaiting_payment: 1,
    awaiting_amount: '40000.00',
    payment_overdue: 0,
  },
};

const paged = (row) => ({ count: 1, total_pages: 1, current_page: 1, results: [row] });

const ANSWERS = [
  [
    /erp-bank-accounts\/$/,
    { bank_accounts: [{ id: 11, bank_name: 'City Bank', account_number: '1001' }] },
  ],
  [/\/details\/$/, SETTLEMENT],
  [/\/quote\/$/, QUOTE],
  [/\/summary\/$/, SUMMARY],
  [/loan-settlements\/fetch-all\/$/, paged(SETTLEMENT)],
  [
    /\/browse\/$/,
    paged({
      ...PEOPLE,
      id: 3,
      loan_id: 12,
      loan_type_name: 'Personal Loan',
      source: 'PAYROLL',
      source_label: 'Payroll',
      pay_period_name: 'November 2026',
      repayment_date: '2026-11-30',
      amount_paid: '5000.00',
      balance_after: '40000.00',
    }),
  ],
  [
    /\/open-loans\/$/,
    paged({
      ...PEOPLE,
      id: 12,
      loan_type_name: 'Personal Loan',
      loan_date: '2026-01-01',
      loan_amount: '60000.00',
      total_paid: '20000.00',
      remaining_balance: '40000.00',
      arrears: '5000.00',
      next_deduction: '5000.00',
      settlement_id: null,
    }),
  ],
];

describe('Settlement pages', () => {
  let container;
  let root;
  let get;

  const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 60)));
  const render = async (node) => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await act(async () =>
      root.render(<QueryClientProvider client={client}>{node}</QueryClientProvider>)
    );
    await settle();
    await settle();
  };
  const button = (text) =>
    [...document.querySelectorAll('button')].find((el) => el.textContent.trim() === text);

  beforeEach(() => {
    granted = EVERYTHING;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    get = vi.spyOn(http, 'get').mockImplementation(async (url) => {
      const match = ANSWERS.find(([pattern]) => pattern.test(url));
      return match ? match[1] : { results: [] };
    });
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  const hr = (
    <SettlementDetails
      config={LOAN_SETTLEMENT_CONFIG}
      api={loanSettlementApi}
      listUrl="/loan/loan-repayments"
      guideId="loan-repayments/settlement"
    />
  );

  it('gives Finance the payment and void actions', async () => {
    await render(hr);
    expect(container.textContent).toContain('Settlement #7');
    expect(container.textContent).toContain('slip.pdf');
    expect(container.textContent).toMatch(/still expected/);
    ['Record Payment', 'Close Without the Rest', 'Void'].forEach((label) =>
      expect(button(label), label).toBeTruthy()
    );
  });

  it('hides them from someone who may only approve', async () => {
    granted = { view: true, submit: true };
    await render(hr);
    expect(container.textContent).toContain('Settlement #7');
    ['Record Payment', 'Close Without the Rest', 'Void'].forEach((label) =>
      expect(button(label), label).toBeFalsy()
    );
  });

  it("shows an employee the same settlement with none of Finance's actions", async () => {
    await render(
      <SettlementDetails
        config={MY_LOAN_SETTLEMENT_CONFIG}
        api={myLoanSettlementApi}
        listUrl="/loan/my-loans?tab=settlements"
        guideId="my-loans/settlement"
      />
    );
    expect(get).toHaveBeenCalledWith(
      expect.stringContaining('/loan/employee/settlements/7/details/'),
      expect.anything()
    );
    expect(container.textContent).toContain('Payments Received');
    ['Record Payment', 'Close Without the Rest', 'Void'].forEach((label) =>
      expect(button(label), label).toBeFalsy()
    );
  });

  it('records a payment on the same form a disbursement uses', async () => {
    const post = vi.spyOn(http, 'post').mockResolvedValue({ ...SETTLEMENT, status: 'COMPLETED' });
    await render(hr);
    await act(async () => button('Record Payment').click());
    await settle();
    const modal = document.querySelector('.modal');
    const pick = async (field, text) => {
      await act(async () => modal.querySelector(`[data-name="${field}"] .form-control`).click());
      const option = [...document.querySelectorAll('[data-guide-popup="true"] button')].find((el) =>
        el.textContent.includes(text)
      );
      await act(async () => option.click());
      await settle();
    };
    const submit = async () => {
      const save = [...modal.querySelectorAll('button')].find(
        (el) => el.textContent.trim() === 'Record Payment'
      );
      await act(async () => save.click());
      await settle();
    };

    expect(modal.textContent).toContain('Still to receive');
    expect(modal.querySelector('#receipt_amount').value).toBe('40000');

    expect(modal.querySelector('[data-name="payment_method"]').textContent).toContain('Cash');
    await pick('payment_method', 'Cheque');
    expect(modal.textContent).toContain('Received Into');
    // The employee's cheque, not one of ours.
    expect(modal.textContent).not.toContain('Cheque Book');
    await submit();
    expect(post).not.toHaveBeenCalled();
    expect(modal.textContent).toContain('Choose the bank account the money went into.');
    expect(modal.textContent).toContain('Enter the cheque number.');

    await pick('erp_bank_account_id', 'City Bank');
    const number = modal.querySelector('#incoming_cheque_number');
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(number, 'C-77');
      number.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await submit();
    const [url, payload] = post.mock.calls[0];
    expect(url).toBe('/api/service_payroll/loan-settlements/7/receive/');
    expect(payload).toMatchObject({
      amount: '40000',
      payment_method: 'CHEQUE',
      cheque_number: 'C-77',
      expected_received: '20000.00',
    });
    expect(String(payload.erp_bank_account_id)).toBe('11');
  });

  it('prices the loan, saves a draft and opens it', async () => {
    const post = vi.spyOn(http, 'post').mockResolvedValue({ id: 31, company_id: 5 });
    await render(
      <SettleLoanButton
        loan={{ id: 12, label: 'Personal Loan', status: 'ACTIVE', remaining_balance: '60000.00' }}
        api={loanSettlementApi}
        companyId={5}
      />
    );
    await act(async () => button('Settle Loan').click());
    await settle();
    await settle();
    expect(document.body.textContent).toContain('60,000');
    expect(button('Save Draft').disabled).toBe(false);
    await act(async () => button('Save Draft').click());
    await settle();
    expect(post).toHaveBeenCalledWith(
      '/api/service_payroll/loan-settlements/create/',
      expect.objectContaining({ loan: 12, settlement_type: 'FULL' }),
      ...post.mock.calls[0].slice(2)
    );
    expect(ROUTER.push).toHaveBeenCalledWith('/loan/loan-repayments/settlements/31?company=5');
  });

  it.each([
    ['Repayments', RepaymentsTab, 'November 2026'],
    ['Settlements', SettlementsTab, 'Partially Received'],
    ['Open Loans', OpenLoansTab, 'Personal Loan'],
  ])('lists %s from the server', async (_name, Tab, text) => {
    await render(<Tab companyId="5" can={EVERYTHING} />);
    expect(container.textContent).toContain('Alice Rahman');
    expect(container.textContent).toContain(text);
  });
});
