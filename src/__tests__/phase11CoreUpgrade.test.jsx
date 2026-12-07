import React, { act } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { FormProvider, useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  erpMoney,
  addMoney,
  subMoney,
  mulMoney,
  divMoney,
  roundMoney,
  percentOf,
  sumMoney,
  computeLineTotal,
  computeDocumentTotals,
  isBalanced,
  handleFormError,
  extractErrorMessage,
  readEventValue,
  todayDhaka,
  shiftDate,
  inclusiveDayCount,
  resolveAction,
  partitionActions,
  VoucherLink,
  VoucherStatusBadge,
  voucherHref,
  KpiStrip,
  AnalyticsDrawerStrip,
  ReportExplorerFrame,
  FormSection,
  RHFSearchableCheckboxList,
  CrudFormModal,
  flattenFormFields,
  buildInitialFormValues,
  CrudDetailModal,
  WorkflowActionModal,
  DetailsHeader,
  RHFDatePicker,
  UniversalSearchableDropdown,
} from '@/core';
import UiVoucherLink from '@/components/ui/VoucherLink';
import AccountingVoucherLink from '@/components/accounting/VoucherLink';
import * as toastMod from '@/core/utils/toast';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: ({ icon, className }) => <span data-icon={icon} className={className} />,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/test-route',
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({ id: '1' }),
}));

describe('Phase 1.1 — @/core Upgrade for Arch A, B, C & Shared Primitives', () => {
  let container = null;
  let root = null;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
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
    vi.restoreAllMocks();
  });

  describe('1. erpMoney — BigInt Fixed-Point Financial Arithmetic', () => {
    it('eliminates IEEE-754 floating-point drift on add/sub/mul/div/sum', () => {
      expect(addMoney(0.1, 0.2)).toBe(0.3);
      expect(subMoney(100, 33.33)).toBe(66.67);
      expect(mulMoney('19.99', 3)).toBe(59.97);
      expect(divMoney(100, 3, 2)).toBe(33.33);
      expect(divMoney(100, 0)).toBe(0);
      expect(percentOf(1250, 15)).toBe(187.5);
      expect(sumMoney([0.1, 0.2, 0.3, 0.4])).toBe(1);
      expect(roundMoney('12.345', 2)).toBe(12.35);
      expect(erpMoney.toDecimalString(erpMoney.toUnits('1234.5', 4), 2, 4)).toBe('1234.50');
    });

    it('computes commercial line-item waterfall and document totals accurately', () => {
      const line = computeLineTotal({
        quantity: 10,
        unitPrice: 250,
        discountPct: 10,
        taxPct: 15,
        aitPct: 5,
        deductAit: false,
      });
      expect(line).toEqual({
        gross: 2500,
        discount: 250,
        net: 2250,
        tax: 337.5,
        vat: 337.5,
        ait: 112.5,
        total: 2587.5,
      });

      const totals = computeDocumentTotals(
        [
          { quantity: 2, unit_price: 100, tax_pct: 10 },
          { quantity: 1, unit_price: 50, discount_amount: 10 },
        ],
        [
          { type: 'ADD', amount: 15 },
          { type: 'DEDUCT', amount: 5 },
        ]
      );
      expect(totals.subtotal).toBe(250);
      expect(totals.discountTotal).toBe(10);
      expect(totals.netTotal).toBe(240);
      expect(totals.taxTotal).toBe(20);
      expect(totals.adjustmentTotal).toBe(10);
      expect(totals.grandTotal).toBe(270);
    });

    it('checks Dr === Cr balance accurately', () => {
      expect(isBalanced(1234.56, 1234.56)).toBe(true);
      expect(isBalanced(addMoney(0.1, 0.2), 0.3)).toBe(true);
      expect(isBalanced(100, 99.99)).toBe(false);
      expect(isBalanced(100, 99.99, { tolerance: 0.01 })).toBe(true);
    });
  });

  describe('2. handleFormError, readEventValue & Dhaka Date Helpers', () => {
    it('maps field errors via form.setError without double-toasting and toasts unmapped errors', () => {
      const toastSpy = vi.spyOn(toastMod, 'showToast').mockImplementation(() => {});
      const setError = vi.fn();

      const fieldRes = handleFormError(
        { response: { data: { code: ['Code already exists.'] } } },
        { setError },
        'Fallback error'
      );
      expect(fieldRes.mapped).toBe(true);
      expect(setError).toHaveBeenCalledWith('code', {
        type: 'server',
        message: 'Code already exists.',
      });
      expect(toastSpy).not.toHaveBeenCalled();

      const detailRes = handleFormError(
        { response: { data: { detail: 'Fiscal period is closed.' } } },
        { setError },
        'Fallback error'
      );
      expect(detailRes.mapped).toBe(false);
      expect(detailRes.message).toBe('Fiscal period is closed.');
      expect(toastSpy).toHaveBeenCalledWith('Fiscal period is closed.', 'danger');
      expect(extractErrorMessage(new Error('Boom'))).toBe('Boom');
    });

    it('normalizes synthetic events and raw values via readEventValue', () => {
      expect(readEventValue({ target: { value: '42' } })).toBe('42');
      expect(readEventValue('raw-val')).toBe('raw-val');
      expect(readEventValue(null)).toBe('');
      expect(readEventValue(undefined)).toBe('');
    });

    it('exports Dhaka date helpers accurately', () => {
      expect(todayDhaka()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(shiftDate('2026-01-31', 1)).toBe('2026-02-01');
      expect(inclusiveDayCount('2026-01-01', '2026-01-05')).toBe(5);
    });
  });

  describe('3. Unified VoucherLink (Single Source of Truth)', () => {
    it('re-exports the exact same VoucherLink from ui and accounting shims', () => {
      expect(UiVoucherLink).toBe(VoucherLink);
      expect(AccountingVoucherLink).toBe(VoucherLink);
    });

    it('supports both ERP flat props and HRM object props including FAILED state', () => {
      expect(voucherHref('je-99', 'comp-1')).toBe('/accounting/voucher-details/je-99?comp=comp-1');
      expect(voucherHref({ journal_entry_id: 'je-42' }, 'comp-2')).toBe(
        '/accounting/voucher-details/je-42?comp=comp-2'
      );

      const erpHtml = renderToStaticMarkup(
        <VoucherLink entryId="je-10" docNo="JV-2026-0010" status="POSTED" company="c-1" />
      );
      expect(erpHtml).toContain('/accounting/voucher-details/je-10?comp=c-1');
      expect(erpHtml).toContain('JV-2026-0010');
      expect(erpHtml).toContain('Posted');

      const hrmFailedHtml = renderToStaticMarkup(
        <VoucherLink
          voucher={{ status: 'FAILED', last_error: 'Missing loan receivable GL account' }}
          companyId="c-2"
        />
      );
      expect(hrmFailedHtml).toContain('Not posted');
      expect(hrmFailedHtml).toContain('Missing loan receivable GL account');

      const badgeHtml = renderToStaticMarkup(<VoucherStatusBadge status="SUBMITTED" />);
      expect(badgeHtml).toContain('Awaiting posting');
    });
  });

  describe('4. resolveAction & partitionActions (visible/disabled/feature/makerChecker)', () => {
    it('evaluates visible, visibleWhen, hidden, disabled, cross-feature RBAC, and makerChecker', () => {
      const hiddenByVisibleWhen = resolveAction(
        { key: 'submit', visibleWhen: (r) => r.status === 'DRAFT' },
        { record: { status: 'APPROVED' }, can: { submit: true }, handlers: { submit: vi.fn() } }
      );
      expect(hiddenByVisibleWhen).toBeNull();

      const crossFeatureDenied = resolveAction(
        { key: 'returnAsset', feature: 'my-asset-return-requests', permission: 'create', onClick: vi.fn() },
        {
          record: { status: 'APPROVED' },
          can: { create: true },
          canByFeature: { 'my-asset-return-requests': { create: false } },
        }
      );
      expect(crossFeatureDenied).toBeNull();

      const selfApprovalBlocked = resolveAction(
        { key: 'approve', makerChecker: true },
        {
          record: { status: 'SUBMITTED', created_by: 77 },
          can: { approve: true },
          handlers: { approve: vi.fn() },
          currentUserId: 77,
        }
      );
      expect(selfApprovalBlocked).not.toBeNull();
      expect(selfApprovalBlocked.disabled).toBe(true);
      expect(selfApprovalBlocked.disabledReason).toContain('Maker cannot approve');

      const peerApprovalAllowed = resolveAction(
        { key: 'approve', makerChecker: true },
        {
          record: { status: 'SUBMITTED', created_by: 77 },
          can: { approve: true },
          handlers: { approve: vi.fn() },
          currentUserId: 88,
        }
      );
      expect(peerApprovalAllowed.disabled).toBe(false);

      const { primaryActions, dropdownActions } = partitionActions(
        ['submit', 'edit', 'history'],
        {
          record: { status: 'DRAFT' },
          can: { submit: true, update: true, auditView: true },
          handlers: { submit: vi.fn(), edit: vi.fn(), history: vi.fn() },
        }
      );
      expect(primaryActions.map((a) => a.key)).toEqual(['submit']);
      expect(dropdownActions.map((a) => a.key)).toEqual(['edit', 'history']);
    });
  });

  describe('5. CrudFormModal (sections + initializedKeyRef), FormFieldRenderer & RHFSearchableCheckboxList', () => {
    it('flattens fields from sections and builds initial values cleanly', () => {
      const cfg = {
        defaultValues: { name: '', code: '' },
        sections: [
          { key: 'basic', title: 'Basic Info', fields: [{ name: 'name', type: 'text', label: 'Name' }] },
          { key: 'meta', title: 'Meta', fields: [{ name: 'code', type: 'text', label: 'Code' }] },
        ],
      };
      expect(flattenFormFields(cfg).map((f) => f.name)).toEqual(['name', 'code']);
      expect(buildInitialFormValues(cfg, { id: 5, name: 'Warehouse A', code: 'WH-1' }, true)).toEqual({
        name: 'Warehouse A',
        code: 'WH-1',
      });
    });

    it('renders sections with subAnchor guidance IDs and preserves user edits across parent re-renders', () => {
      const onSubmit = vi.fn();
      const makeConfig = () => ({
        modelName: 'Zone',
        schema: z.object({ name: z.string().min(1) }),
        defaultValues: { name: '' },
        sections: [
          {
            key: 'general',
            title: 'General Details',
            fields: [{ name: 'name', type: 'text', label: 'Zone Name', required: true }],
          },
        ],
      });

      act(() => {
        root.render(
          <CrudFormModal
            show={true}
            onHide={vi.fn()}
            formConfig={makeConfig()}
            onSubmit={onSubmit}
            guideId="zone.create"
          />
        );
      });

      expect(document.body.innerHTML).toContain('General Details');
      expect(document.body.innerHTML).toContain('data-guide="zone.create.field.name"');

      const input = document.body.querySelector('input[name="name"]');
      expect(input).not.toBeNull();
      act(() => {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(input, 'North Zone');
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
      expect(input.value).toBe('North Zone');

      // Re-render with a fresh formConfig object identity while modal stays open
      act(() => {
        root.render(
          <CrudFormModal
            show={true}
            onHide={vi.fn()}
            formConfig={makeConfig()}
            onSubmit={onSubmit}
            guideId="zone.create"
          />
        );
      });
      expect(document.body.querySelector('input[name="name"]').value).toBe('North Zone');
    });

    it('renders RHFDatePicker with minDate/maxDate aliases and RHFSearchableCheckboxList', () => {
      function TestForm() {
        const form = useForm({ defaultValues: { start_date: '', roles: ['a'] } });
        return (
          <FormProvider {...form}>
            <FormSection title="Section One" badge="2">
              <RHFDatePicker name="start_date" label="Start Date" minDate="2026-01-01" maxDate="2026-12-31" />
              <RHFSearchableCheckboxList
                name="roles"
                label="Roles"
                options={[
                  { value: 'a', label: 'Approver' },
                  { value: 'b', label: 'Reviewer' },
                ]}
              />
            </FormSection>
          </FormProvider>
        );
      }

      const html = renderToStaticMarkup(<TestForm />);
      expect(html).toContain('Section One');
      expect(html).toContain('Approver');
      expect(html).toContain('Reviewer');
      expect(html).toContain('1 selected');
    });
  });

  describe('6. CrudDetailModal, WorkflowActionModal & DetailsHeader Integration', () => {
    it('renders CrudDetailModal with resolved detailConfig sections, status, and footer buttons', () => {
      const onEdit = vi.fn();
      const detailConfig = {
        title: (r) => `Term: ${r.name}`,
        sections: [
          {
            title: 'Payment Terms',
            fields: [
              { label: 'Code', key: 'code', type: 'code' },
              { label: 'Days', key: 'meta.days' },
            ],
          },
        ],
      };

      act(() => {
        root.render(
          <CrudDetailModal
            show={true}
            onHide={vi.fn()}
            record={{ id: 1, name: 'Net 30', code: 'NET30', status: 'ACTIVE', meta: { days: 30 } }}
            detailConfig={detailConfig}
            onEdit={onEdit}
          />
        );
      });

      expect(document.body.innerHTML).toContain('Term: Net 30');
      expect(document.body.innerHTML).toContain('NET30');
      expect(document.body.innerHTML).toContain('30');
    });

    it('opens WorkflowActionModal from DetailsHeader when action has requiresReason: true', () => {
      const rejectHandler = vi.fn();

      act(() => {
        root.render(
          <DetailsHeader
            title="PO-2026-001"
            status="SUBMITTED"
            backUrl={false}
            actions={['reject']}
            record={{ id: 1, status: 'SUBMITTED' }}
            can={{ reject: true }}
            handlers={{ reject: rejectHandler }}
            showSignatory={false}
          />
        );
      });

      const rejectBtn = Array.from(container.querySelectorAll('button')).find((b) =>
        b.textContent.includes('Reject')
      );
      expect(rejectBtn).toBeDefined();

      act(() => {
        rejectBtn.click();
      });

      // WorkflowActionModal should now be mounted with a Reason textarea
      const textarea = document.body.querySelector('textarea[name="reason"]');
      expect(textarea).not.toBeNull();
    });

    it('renders WorkflowActionModal directly with declarative promptFields', () => {
      act(() => {
        root.render(
          <WorkflowActionModal
            show={true}
            onHide={vi.fn()}
            onSubmit={vi.fn()}
            title="Reverse Journal Entry"
            requiresReason={true}
            reasonField="reversal_reason"
            reasonLabel="Reversal Reason"
            irreversible={true}
            promptFields={[
              { name: 'reversal_date', type: 'date', label: 'Reversal Date', required: true },
            ]}
          />
        );
      });

      expect(document.body.innerHTML).toContain('Reverse Journal Entry');
      expect(document.body.querySelector('textarea[name="reversal_reason"]')).not.toBeNull();
      expect(document.body.innerHTML).toContain('Reversal Date');
    });
  });

  describe('7. KpiStrip, AnalyticsDrawerStrip, ReportExplorerFrame & UniversalSearchableDropdown', () => {
    it('renders KpiStrip, AnalyticsDrawerStrip, and ReportExplorerFrame cleanly', () => {
      const stripHtml = renderToStaticMarkup(
        <KpiStrip
          items={[
            { key: 'total', label: 'Total Vouchers', value: '124', variant: 'primary', icon: 'solar:bill-list-broken' },
            { key: 'posted', label: 'Posted', value: '98', variant: 'success' },
          ]}
        />
      );
      expect(stripHtml).toContain('Total Vouchers');
      expect(stripHtml).toContain('124');
      expect(stripHtml).toContain('Posted');

      const drawerHtml = renderToStaticMarkup(
        <AnalyticsDrawerStrip
          defaultOpen={true}
          items={[{ key: 'k1', label: 'Balance', value: '৳50,000' }]}
        />
      );
      expect(drawerHtml).toContain('Balance');

      const explorerHtml = renderToStaticMarkup(
        <ReportExplorerFrame
          title="Trial Balance Explorer"
          subtitle="As of 2026-12-07"
          badge="Live"
          onRefresh={vi.fn()}
          onExportPdf={vi.fn()}
          onExportExcel={vi.fn()}
          kpis={[{ key: 'dr', label: 'Total Debit', value: '100,000.00' }]}
          filters={<div>Filter Controls</div>}
        >
          <div>Ledger Table Body</div>
        </ReportExplorerFrame>
      );
      expect(explorerHtml).toContain('Trial Balance Explorer');
      expect(explorerHtml).toContain('Filter Controls');
      expect(explorerHtml).toContain('Total Debit');
      expect(explorerHtml).toContain('Ledger Table Body');
    });

    it('keeps UniversalSearchableDropdown onChange backward-compatible and emits onValueChange / emitRawValue', () => {
      const onChange = vi.fn();
      const onValueChange = vi.fn();

      act(() => {
        root.render(
          <UniversalSearchableDropdown
            name="currency"
            options={[
              { value: 'BDT', label: 'BDT' },
              { value: 'USD', label: 'USD' },
            ]}
            value="BDT"
            onChange={onChange}
            onValueChange={onValueChange}
            renderInPortal={false}
          />
        );
      });

      // Click trigger to open menu
      const trigger = container.querySelector('.form-control');
      expect(trigger).not.toBeNull();
      act(() => {
        trigger.click();
      });

      const usdItem = Array.from(container.querySelectorAll('div, button, li, span')).find(
        (el) => el.textContent === 'USD' && el.children.length === 0
      );
      expect(usdItem).toBeDefined();
      act(() => {
        usdItem.click();
      });

      expect(onValueChange).toHaveBeenCalledWith('USD', expect.objectContaining({ value: 'USD', label: 'USD' }));
      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({ target: { name: 'currency', value: 'USD' }, value: 'USD' }),
        expect.objectContaining({ value: 'USD' })
      );

      // Verify emitRawValue={true} emits scalar value directly to onChange
      const rawOnChange = vi.fn();
      act(() => {
        root.render(
          <UniversalSearchableDropdown
            name="currency"
            options={[
              { value: 'BDT', label: 'BDT' },
              { value: 'EUR', label: 'EUR' },
            ]}
            value="BDT"
            onChange={rawOnChange}
            emitRawValue={true}
            renderInPortal={false}
          />
        );
      });
      act(() => {
        container.querySelector('.form-control').click();
      });
      const eurItem = Array.from(container.querySelectorAll('div, button, li, span')).find(
        (el) => el.textContent === 'EUR' && el.children.length === 0
      );
      expect(eurItem).toBeDefined();
      act(() => {
        eurItem.click();
      });
      expect(rawOnChange).toHaveBeenCalledWith('EUR', expect.objectContaining({ value: 'EUR', label: 'EUR' }));
    });
  });
});
