// @vitest-environment jsdom
import React, { act } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRoot } from 'react-dom/client';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import {
  RHFLineItemsGrid,
  DocumentTotalsCard,
  CrudDocumentLinesSection,
  AccountingTraceCard,
  GLPreviewPanel,
  DocumentAttachmentsSection,
  computeCommercialTotals,
  computeJournalTotals,
  normalizeDocumentAttachments,
  normalizeAccountingVouchers,
  applyServerErrors,
  zodResolver,
  mulMoney,
} from '@/core';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/procurement-management/purchase-order/10',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/context/useLayoutContext', () => ({
  useLayoutContext: () => ({ theme: 'light' }),
}));

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: ({ icon, className }) => <span data-icon={icon} className={className} />,
}));

vi.mock('@/components/ui/AppModal', () => ({
  default: ({ show, title, children, onSubmit, submitLabel, extraFooterActions }) =>
    show ? (
      <div data-testid="mock-app-modal">
        <div data-testid="modal-title">{title}</div>
        <div>{children}</div>
        {extraFooterActions}
        {onSubmit && (
          <button type="button" data-testid="modal-submit" onClick={onSubmit}>
            {submitLabel || 'Submit'}
          </button>
        )}
      </div>
    ) : null,
}));

vi.mock('@/components/modals/ActionConfirmModal', () => ({
  default: ({ show, title, itemName, onConfirm, actionName }) =>
    show ? (
      <div data-testid="mock-confirm-modal">
        <div>{title}</div>
        <div>{itemName}</div>
        <button type="button" data-testid="confirm-action-btn" onClick={onConfirm}>
          {actionName || 'Confirm'}
        </button>
      </div>
    ) : null,
}));

vi.mock('@/core/utils/toast', () => ({
  showToast: vi.fn(),
}));

const setInputValue = (input, value) => {
  const nativeSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    'value'
  ).set;
  nativeSetter.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
};

describe('Arch D Core Engine — Helpers & Row-Indexed Server Errors', () => {
  it('applyServerErrors maps flat, array-indexed, and object-indexed line errors into RHF paths', () => {
    const setError = vi.fn();

    const applied = applyServerErrors(
      {
        data: {
          status: 400,
          detail: 'Validation failed',
          reference_no: ['Reference already exists.'],
          lines: [
            {},
            {
              quantity: ['Must be greater than 0.'],
              unit_price: ['Required field.'],
              non_field_errors: ['Line total mismatch.'],
            },
          ],
          allocations: {
            0: { amount: ['Exceeds open balance.'] },
          },
        },
      },
      setError
    );

    expect(applied).toBe(true);
    expect(setError).toHaveBeenCalledWith('reference_no', {
      type: 'server',
      message: 'Reference already exists.',
    });
    expect(setError).toHaveBeenCalledWith('lines.1.quantity', {
      type: 'server',
      message: 'Must be greater than 0.',
    });
    expect(setError).toHaveBeenCalledWith('lines.1.unit_price', {
      type: 'server',
      message: 'Required field.',
    });
    expect(setError).toHaveBeenCalledWith('lines.1.root', {
      type: 'server',
      message: 'Line total mismatch.',
    });
    expect(setError).toHaveBeenCalledWith('allocations.0.amount', {
      type: 'server',
      message: 'Exceeds open balance.',
    });
    expect(setError).toHaveBeenCalledTimes(5);
  });

  it('computeCommercialTotals performs exact erpMoney waterfall math without float drift', () => {
    const result = computeCommercialTotals(
      [
        { quantity: 1, unit_price: 0.1, discount_percent: 0, tax_percent: 0 },
        { quantity: 1, unit_price: 0.2, discount_percent: 0, tax_percent: 0 },
      ],
      { decimals: 2 }
    );
    expect(result.subtotal).toBe(0.3);
    expect(result.grandTotal).toBe(0.3);

    const commercial = computeCommercialTotals(
      [
        { quantity: 10, unit_price: 100, discount_percent: 10, tax_percent: 15, ait_percent: 5 },
      ],
      {
        headerDiscountAmount: 50,
        shippingCharge: 25,
        otherCharges: 10,
        deductAit: true,
      }
    );
    // Gross 1000 -> Line discount 100 -> Line net 900 -> Tax 135, AIT 45
    // Header discount 50 -> Net 850 -> + Tax 135 - AIT 45 + Shipping 25 + Other 10 = 975
    expect(commercial.subtotal).toBe(1000);
    expect(commercial.lineDiscountTotal).toBe(100);
    expect(commercial.headerDiscount).toBe(50);
    expect(commercial.discountTotal).toBe(150);
    expect(commercial.netTotal).toBe(850);
    expect(commercial.taxTotal).toBe(135);
    expect(commercial.aitTotal).toBe(45);
    expect(commercial.grandTotal).toBe(975);
  });

  it('computeJournalTotals validates exact Dr/Cr balance and reports differences', () => {
    const balanced = computeJournalTotals([
      { debit: 100.1, credit: 0 },
      { debit: 200.2, credit: 0 },
      { debit: 0, credit: 300.3 },
    ]);
    expect(balanced).toMatchObject({
      totalDebit: 300.3,
      totalCredit: 300.3,
      difference: 0,
      balanced: true,
    });

    const unbalanced = computeJournalTotals([
      { debit: 500, credit: 0 },
      { debit: 0, credit: 499.95 },
    ]);
    expect(unbalanced).toMatchObject({
      totalDebit: 500,
      totalCredit: 499.95,
      difference: 0.05,
      absDifference: 0.05,
      balanced: false,
    });
  });

  it('normalizes heterogeneous attachments and accounting vouchers cleanly', () => {
    const atts = normalizeDocumentAttachments([
      'https://cdn.example.com/docs/invoice-01.pdf?sig=abc',
      { id: 7, file_name: 'pod-photo.jpg', url: '/media/pod.jpg', file_size: 2048 },
    ]);
    expect(atts).toHaveLength(2);
    expect(atts[0]).toMatchObject({ name: 'invoice-01.pdf', isPdf: true, isImage: false });
    expect(atts[1]).toMatchObject({ id: 7, name: 'pod-photo.jpg', isImage: true, sizeText: '2.0 KB' });

    const vouchers = normalizeAccountingVouchers({
      record: {
        journal_entry_id: 42,
        voucher_no: 'JV-2026-0042',
        voucher_status: 'POSTED',
        reversal_journal_entry_id: 43,
        reversal_voucher_no: 'JV-2026-0043',
      },
    });
    expect(vouchers).toHaveLength(2);
    expect(vouchers[0]).toMatchObject({ label: 'Journal Voucher', entryId: 42, docNo: 'JV-2026-0042' });
    expect(vouchers[1]).toMatchObject({ label: 'Reversal Voucher', entryId: 43, docNo: 'JV-2026-0043' });

    const salesVouchers = normalizeAccountingVouchers({
      record: {
        voucher: 77,
        voucher_no: 'JV-2026-0077',
        voucher_status: 'POSTED',
        reversal_voucher_id: 78,
        reversal_voucher_no: 'JV-2026-0078',
      },
    });
    expect(salesVouchers).toHaveLength(2);
    expect(salesVouchers[0]).toMatchObject({ entryId: 77, docNo: 'JV-2026-0077' });
    expect(salesVouchers[1]).toMatchObject({ entryId: 78, docNo: 'JV-2026-0078' });
  });
});

describe('Arch D Core Engine — Interactive DOM Components', () => {
  let container;
  let root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.clearAllMocks();
  });

  it('RHFLineItemsGrid editable mode adds/duplicates/removes rows, computes totals, and surfaces row-indexed errors', async () => {
    const schema = z.object({
      lines: z
        .array(
          z.object({
            item: z.string().min(1, 'Item required'),
            quantity: z.coerce.number().positive('Qty must be positive'),
            unit_price: z.coerce.number().min(0),
          })
        )
        .min(1, 'At least one line is required'),
    });

    let formApi;
    function EditableHarness() {
      const form = useForm({
        resolver: zodResolver(schema),
        defaultValues: {
          lines: [{ item: 'Cement', quantity: '2', unit_price: '100' }],
        },
      });
      formApi = form;

      return (
        <RHFLineItemsGrid
          control={form.control}
          setValue={form.setValue}
          name="lines"
          title="Order Lines"
          allowDuplicate={true}
          emptyRow={{ item: '', quantity: '1', unit_price: '0' }}
          columns={[
            { name: 'item', label: 'Item', type: 'text', required: true },
            { name: 'quantity', label: 'Qty', type: 'quantity', required: true },
            { name: 'unit_price', label: 'Unit Price', type: 'currency' },
            {
              key: 'line_total',
              label: 'Total',
              type: 'computed',
              isMoney: true,
              compute: (row) => mulMoney(row?.quantity || 0, row?.unit_price || 0),
            },
          ]}
        />
      );
    }

    await act(async () => {
      root.render(<EditableHarness />);
    });

    expect(container.textContent).toContain('Order Lines');
    expect(container.textContent).toContain('1 line');
    expect(container.textContent).toContain('200.00');

    // Add a line
    const addBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Add Line')
    );
    await act(async () => {
      addBtn.click();
    });
    expect(container.textContent).toContain('2 lines');

    // Duplicate line 1
    const dupBtn = container.querySelector('button[aria-label="Duplicate line 1"]');
    await act(async () => {
      dupBtn.click();
    });
    expect(container.textContent).toContain('3 lines');

    // Trigger row-indexed server error on line 2 (index 1)
    await act(async () => {
      applyServerErrors(
        { data: { lines: [{}, { quantity: ['Exceeds stock balance'], non_field_errors: ['Invalid row'] }] } },
        formApi.setError
      );
    });
    expect(container.textContent).toContain('Exceeds stock balance');
    expect(container.textContent).toContain('Line #2: Invalid row');

    // Remove line 2
    const removeBtn = container.querySelector('button[aria-label="Remove line 2"]');
    await act(async () => {
      removeBtn.click();
    });
    expect(container.textContent).toContain('2 lines');
  });

  it('RHFLineItemsGrid pick mode toggles row selection, disables unpicked inputs, and enforces maxField', async () => {
    function PickHarness() {
      const form = useForm({
        defaultValues: {
          lines: [
            { selected: true, item_name: 'Steel Rod', remaining_qty: 5, quantity: '5' },
            { selected: true, item_name: 'Sand', remaining_qty: 10, quantity: '10' },
          ],
        },
      });

      return (
        <RHFLineItemsGrid
          control={form.control}
          setValue={form.setValue}
          name="lines"
          mode="pick"
          title="Pick Lines to Receive"
          columns={[
            { name: 'item_name', label: 'Item', type: 'readonly' },
            { name: 'remaining_qty', label: 'Remaining', type: 'readonly', align: 'end' },
            { name: 'quantity', label: 'Receive Qty', type: 'quantity', maxField: 'remaining_qty' },
          ]}
        />
      );
    }

    await act(async () => {
      root.render(<PickHarness />);
    });

    expect(container.textContent).toContain('2 of 2 selected');

    // Uncheck row 2 -> disables row 2 quantity input
    const row2Checkbox = container.querySelector('input[aria-label="Select line 2"]');
    await act(async () => {
      row2Checkbox.click();
    });
    expect(container.textContent).toContain('1 of 2 selected');

    const qtyInputs = container.querySelectorAll('input[aria-label="Receive Qty"]');
    expect(qtyInputs[0].disabled).toBe(false);
    expect(qtyInputs[1].disabled).toBe(true);

    // Enter value > remaining_qty (5) on row 1 -> displays Max allowed warning
    await act(async () => {
      setInputValue(qtyInputs[0], '8');
    });
    expect(container.textContent).toContain('Max allowed: 5');
  });

  it('DocumentTotalsCard renders both commercial waterfall and journal Dr/Cr balance check', async () => {
    await act(async () => {
      root.render(
        <div>
          <DocumentTotalsCard
            title="Commercial Summary"
            currencySymbol="৳"
            lines={[
              { quantity: 2, unit_price: 500, discount_percent: 10, tax_percent: 15 },
            ]}
            calcOptions={{ shippingCharge: 50 }}
          />
          <DocumentTotalsCard
            mode="journal"
            lines={[
              { debit: 1000, credit: 0 },
              { debit: 0, credit: 950 },
            ]}
          />
        </div>
      );
    });

    expect(container.textContent).toContain('Commercial Summary');
    // Gross 1000, Discount 100, Net 900, VAT 135, Shipping 50 => Grand Total 1,085.00
    expect(container.textContent).toContain('1,085.00');
    const journalEl = container.querySelector('[data-testid="document-totals-journal"]');
    expect(journalEl.getAttribute('data-balanced')).toBe('false');
    expect(container.textContent).toContain('Unbalanced');
    expect(container.textContent).toContain('50.00');
  });

  it('CrudDocumentLinesSection supports modal CRUD mode and inline edit + readOnly fallback', async () => {
    const onAddLine = vi.fn().mockResolvedValue(undefined);
    const onDeleteLine = vi.fn().mockResolvedValue(undefined);
    const onSaveLines = vi.fn().mockResolvedValue(undefined);

    const MockLineModal = ({ show, onSubmit }) =>
      show ? (
        <div data-testid="custom-line-modal">
          <button
            type="button"
            data-testid="submit-custom-line"
            onClick={() => onSubmit({ item_name: 'Brick', quantity: 100 })}
          >
            Save Line
          </button>
        </div>
      ) : null;

    // 1. Modal mode
    await act(async () => {
      root.render(
        <CrudDocumentLinesSection
          mode="modal"
          title="PO Lines"
          lines={[{ id: 1, item_name: 'Cement', quantity: 5, unit_price: 100 }]}
          columns={[
            { key: 'item_name', label: 'Item' },
            { key: 'quantity', label: 'Qty', align: 'end' },
          ]}
          LineModal={MockLineModal}
          onAddLine={onAddLine}
          onDeleteLine={onDeleteLine}
          showTotals={true}
        />
      );
    });

    expect(container.textContent).toContain('PO Lines');
    expect(container.textContent).toContain('Cement');
    expect(container.textContent).toContain('500.00');

    const addBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Add Line')
    );
    await act(async () => {
      addBtn.click();
    });
    const submitModalBtn = container.querySelector('[data-testid="submit-custom-line"]');
    await act(async () => {
      submitModalBtn.click();
    });
    expect(onAddLine).toHaveBeenCalledWith({ item_name: 'Brick', quantity: 100 }, undefined);

    // 2. Inline mode with Save Lines
    await act(async () => {
      root.render(
        <CrudDocumentLinesSection
          mode="inline"
          title="RFQ Inline Lines"
          lines={[{ item_name: 'Pipe', quantity: '4', unit_price: '50' }]}
          columns={[
            { name: 'item_name', label: 'Item', type: 'text' },
            { name: 'quantity', label: 'Qty', type: 'quantity' },
            { name: 'unit_price', label: 'Rate', type: 'currency' },
          ]}
          onSaveLines={onSaveLines}
          showTotals={true}
        />
      );
    });

    const qtyInput = container.querySelector('input[aria-label="Qty"]');
    await act(async () => {
      setInputValue(qtyInput, '6');
    });
    expect(container.textContent).toContain('Unsaved changes');
    expect(container.textContent).toContain('300.00');

    const saveLinesBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent.includes('Save Lines')
    );
    await act(async () => {
      saveLinesBtn.click();
    });
    expect(onSaveLines).toHaveBeenCalledTimes(1);
    expect(onSaveLines.mock.calls[0][0][0]).toMatchObject({ item_name: 'Pipe', quantity: '6' });
  });

  it('AccountingTraceCard composes VoucherLink traceability and balanced GLPreviewPanel', async () => {
    await act(async () => {
      root.render(
        <AccountingTraceCard
          companyId="comp-1"
          record={{
            journal_entry_id: 90,
            voucher_no: 'JV-2026-0090',
            voucher_status: 'POSTED',
          }}
          glLines={[
            { account: 'Inventory Asset', accountCode: '1200', debit: 1500.25, credit: 0 },
            { account: 'GRNI Clearing', accountCode: '2150', debit: 0, credit: 1500.25 },
          ]}
          glNote="Posts automatically on approval"
        />
      );
    });

    expect(container.textContent).toContain('Accounting & GL Trace');
    expect(container.textContent).toContain('JV-2026-0090');
    expect(container.textContent).toContain('Inventory Asset');
    expect(container.textContent).toContain('1,500.25');
    expect(container.textContent).toContain('Posts automatically on approval');
    const previewEl = container.querySelector('[data-testid="gl-preview-panel"]');
    expect(previewEl.getAttribute('data-balanced')).toBe('true');

    // Standalone GLPreviewPanel unbalanced check
    await act(async () => {
      root.render(
        <GLPreviewPanel
          lines={[
            { account: 'Cash', debit: 100, credit: 0 },
            { account: 'Revenue', debit: 0, credit: 90 },
          ]}
        />
      );
    });
    expect(container.querySelector('[data-testid="gl-preview-panel"]').getAttribute('data-balanced')).toBe('false');
    expect(container.textContent).toContain('Unbalanced');
  });

  it('DocumentAttachmentsSection renders attachments, previews via AppModal, uploads, and confirms delete', async () => {
    const onUpload = vi.fn().mockResolvedValue(undefined);
    const onDelete = vi.fn().mockResolvedValue(undefined);

    await act(async () => {
      root.render(
        <DocumentAttachmentsSection
          attachments={[
            { id: 1, file_name: 'signed-po.pdf', url: 'https://example.com/signed-po.pdf', size: 102400 },
            { id: 2, file_name: 'delivery-pod.png', url: 'https://example.com/pod.png', size: 51200 },
          ]}
          onUpload={onUpload}
          onDelete={onDelete}
        />
      );
    });

    expect(container.textContent).toContain('signed-po.pdf');
    expect(container.textContent).toContain('100.0 KB');
    expect(container.textContent).toContain('delivery-pod.png');

    // Open preview modal
    const previewBtn = container.querySelector('button[aria-label="Preview delivery-pod.png"]');
    await act(async () => {
      previewBtn.click();
    });
    expect(container.querySelector('[data-testid="mock-app-modal"]')).not.toBeNull();
    expect(container.querySelector('img[alt="delivery-pod.png"]')).not.toBeNull();

    // Open delete confirmation & confirm
    const deleteBtn = container.querySelector('button[aria-label="Delete signed-po.pdf"]');
    await act(async () => {
      deleteBtn.click();
    });
    const confirmBtn = container.querySelector('[data-testid="confirm-action-btn"]');
    await act(async () => {
      confirmBtn.click();
    });
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete.mock.calls[0][0]).toMatchObject({ id: 1, file_name: 'signed-po.pdf' });

    // Upload a file via hidden input
    const fileInput = container.querySelector('input[type="file"]');
    const sampleFile = new File(['hello'], 'receipt.pdf', { type: 'application/pdf' });
    await act(async () => {
      Object.defineProperty(fileInput, 'files', { value: [sampleFile], configurable: true });
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(onUpload).toHaveBeenCalledWith([sampleFile], { description: '' });
  });
});
