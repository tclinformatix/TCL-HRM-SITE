import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
}));

vi.mock('@/context/useLayoutContext', () => ({
  useLayoutContext: () => ({ theme: 'light' }),
}));

vi.mock('@/components/wrappers/IconifyIcon', () => ({
  default: ({ icon, className }) => <span data-icon={icon} className={className} />,
}));

import TableView from '@/components/table/TableView';
import {
  defineColumn,
  buildAlignProps,
  normalizeAlign,
  buildDetailHref,
  makeEmployeeColumn,
  makeStatusColumn,
  makeDateColumn,
  makeCurrencyColumn,
  makeQuantityColumn,
  makePercentColumn,
  makeCodeColumn,
  makeBadgeColumn,
  makeEntityLinkColumn,
  makeTextMetaColumn,
  makeTextColumn,
  makeBooleanColumn,
  makeProgressColumn,
  makeItemColumn,
  makeAuditColumn,
  makeAccountColumn,
  makeVoucherColumn,
} from '@/components/table/columns';

describe('Global Column Factories Suite', () => {
  describe('utils & defineColumn', () => {
    it('normalizes legacy and logical alignments into Bootstrap 5 classes', () => {
      expect(normalizeAlign('left')).toBe('start');
      expect(normalizeAlign('right')).toBe('end');
      expect(normalizeAlign('center')).toBe('center');
      expect(normalizeAlign('END')).toBe('end');
      expect(buildAlignProps('right')).toEqual({
        align: 'end',
        headerClassName: 'text-end',
        className: 'text-end',
      });
    });

    it('builds detail URLs cleanly with optional company_id query', () => {
      expect(buildDetailHref({ basePath: '/employees/', id: 14 })).toBe('/employees/14');
      expect(buildDetailHref({ basePath: '/leave', id: 9, companyId: 3 })).toBe(
        '/leave/9?company_id=3'
      );
      expect(buildDetailHref({ href: '/custom/1', basePath: '/ignored', id: 2 })).toBe(
        '/custom/1'
      );
      expect(buildDetailHref({ basePath: '/employees', id: null })).toBeUndefined();
    });

    it('supports getValue derivation and preserves custom render override identity', () => {
      const col = defineColumn({
        key: 'total',
        label: 'Total',
        align: 'right',
        getValue: (row) => row.a + row.b,
        render: (val) => <span>{val}</span>,
      });
      expect(col.align).toBe('end');
      expect(col.className).toBe('text-end');
      expect(renderToStaticMarkup(col.render(undefined, { a: 2, b: 3 }, 0))).toBe(
        '<span>5</span>'
      );

      const customRender = () => <span>override</span>;
      const overridden = defineColumn(
        {
          key: 'total',
          label: 'Total',
          getValue: () => 999,
          render: () => <span>default</span>,
        },
        { render: customRender, align: 'center', width: '120px' }
      );
      expect(overridden.render).toBe(customRender);
      expect(overridden.align).toBe('center');
      expect(overridden.width).toBe('120px');
    });
  });

  describe('makeEmployeeColumn', () => {
    const sampleRow = {
      id: 44,
      employee_details: {
        employee_full_name: 'Nadia Islam',
        employee_id: 'EMP-102',
        employee_department_name: 'Finance',
        employee_designation_name: 'Senior Accountant',
        employee_status: 'active',
      },
    };

    it('renders canonical EmployeeCell with optional link, status, and meta toggle', () => {
      const col = makeEmployeeColumn({
        basePath: '/leave-management/employee-encashment',
        companyId: 7,
        showStatus: true,
      });

      const html = renderToStaticMarkup(col.render(undefined, sampleRow, 0));
      expect(html).toContain('Nadia Islam');
      expect(html).toContain('(EMP-102)');
      expect(html).toContain('Finance • Senior Accountant');
      expect(html).toContain('href="/leave-management/employee-encashment/44?company_id=7"');
      expect(html).toContain('Active');

      const noMetaCol = makeEmployeeColumn({ showMeta: false, showId: false });
      const noMetaHtml = renderToStaticMarkup(noMetaCol.render(undefined, sampleRow, 0));
      expect(noMetaHtml).toContain('Nadia Islam');
      expect(noMetaHtml).not.toContain('(EMP-102)');
      expect(noMetaHtml).not.toContain('Finance');
    });

    it('supports custom getEmployee extractor and TableView no-nested-anchor guard', () => {
      const linkCol = makeEmployeeColumn({
        basePath: '/employees',
        underlineOnHover: true,
      });
      const linkHtml = renderToStaticMarkup(
        <TableView
          data={[sampleRow]}
          columns={[linkCol]}
          getRowUrl={(r) => `/employees/${r.id}`}
          showSerial={false}
        />
      );
      const anchorCount = (linkHtml.match(/<a\b/g) || []).length;
      expect(anchorCount).toBe(1);

      const plainCol = makeEmployeeColumn({ underlineOnHover: true });
      const plainHtml = renderToStaticMarkup(
        <TableView
          data={[sampleRow]}
          columns={[plainCol]}
          getRowUrl={(r) => `/employees/${r.id}`}
          showSerial={false}
        />
      );
      expect((plainHtml.match(/<a\b/g) || []).length).toBe(1);
    });
  });

  describe('makeStatusColumn', () => {
    it('renders StatusBadge with status_display, defaultValue, and getValue', () => {
      const col = makeStatusColumn({ defaultValue: 'DRAFT' });
      expect(col.align).toBe('center');
      const html = renderToStaticMarkup(
        col.render('pending_approval', { status_display: 'Pending Approval' }, 0)
      );
      expect(html).toContain('Pending Approval');

      const fallbackHtml = renderToStaticMarkup(col.render(null, {}, 0));
      expect(fallbackHtml).toContain('Draft');

      const boolCol = makeStatusColumn({
        key: 'is_applied',
        label: 'Applied',
        getValue: (row, val) => (val ? 'applied' : 'pending_application'),
      });
      expect(renderToStaticMarkup(boolCol.render(false, {}, 0))).toContain(
        'Pending Application'
      );
    });
  });

  describe('makeDateColumn', () => {
    it('defaults to monospace text, supports DateBadge opt-in, date ranges, and creator subline', () => {
      const col = makeDateColumn({ key: 'created_at', label: 'Applied On', byKey: 'created_by.name' });
      const html = renderToStaticMarkup(
        col.render('2026-11-15', { created_by: { name: 'Karim' } }, 0)
      );
      expect(html).toContain('15-11-2026');
      expect(html).toContain('by Karim');
      expect(html).toContain('font-monospace');

      const rangeCol = makeDateColumn({
        key: 'start_date',
        endKey: 'end_date',
        label: 'Period',
      });
      const rangeHtml = renderToStaticMarkup(
        rangeCol.render('2026-11-01', { start_date: '2026-11-01', end_date: '2026-11-05' }, 0)
      );
      expect(rangeHtml).toContain('01-11-2026 → 05-11-2026');

      const sameDayHtml = renderToStaticMarkup(
        rangeCol.render('2026-11-01', { start_date: '2026-11-01', end_date: '2026-11-01' }, 0)
      );
      expect(sameDayHtml).toContain('01-11-2026');
      expect(sameDayHtml).not.toContain('→');

      const badgeCol = makeDateColumn({ variant: 'badge', badgeVariant: 'info' });
      const badgeHtml = renderToStaticMarkup(badgeCol.render('2026-12-02', {}, 0));
      expect(badgeHtml).toContain('02-12-2026');
      expect(badgeHtml).toContain('badge-soft-info');

      const stackedRangeCol = makeDateColumn({
        key: 'effective_from',
        endKey: 'effective_to',
        rangeLayout: 'stacked',
      });
      const stackedHtml = renderToStaticMarkup(
        stackedRangeCol.render(
          '2026-01-01',
          { effective_from: '2026-01-01', effective_to: '2026-12-31' },
          0
        )
      );
      expect(stackedHtml).toContain('From: 01-01-2026');
      expect(stackedHtml).toContain('To: 31-12-2026');
    });
  });

  describe('makeCurrencyColumn, makeQuantityColumn & makePercentColumn', () => {
    it('formats BDT currency, negative values, multi-currency, and null dashes', () => {
      const col = makeCurrencyColumn({ key: 'amount', tone: 'success', weight: 'bold' });
      expect(col.align).toBe('end');
      expect(renderToStaticMarkup(col.render(12500.5, {}, 0))).toContain('৳12,500.50');
      expect(renderToStaticMarkup(col.render(-50, {}, 0))).toContain('৳0.00');
      expect(renderToStaticMarkup(col.render(null, {}, 0))).toContain('—');

      const signedCol = makeCurrencyColumn({ allowNegative: true, currencyKey: 'currency' });
      const signedHtml = renderToStaticMarkup(
        signedCol.render(-250.5, { currency: 'USD' }, 0)
      );
      expect(signedHtml).toContain('-250.50 USD');
    });

    it('formats quantities with decimals, dynamic units, and badge mode', () => {
      const qtyCol = makeQuantityColumn();
      expect(renderToStaticMarkup(qtyCol.render(4.5, {}, 0))).toContain('4.500');

      const daysCol = makeQuantityColumn({
        key: 'days',
        label: 'Days',
        align: 'center',
        decimals: 0,
        maxDecimals: 2,
        asBadge: true,
        badgeVariant: (n) => (n > 0 ? 'info' : 'secondary'),
        icon: 'solar:clock-circle-bold-duotone',
        unit: (n) => (n === 1 ? 'Day' : 'Days'),
      });
      expect(renderToStaticMarkup(daysCol.render(1, {}, 0))).toContain('1 Day');
      expect(renderToStaticMarkup(daysCol.render(2.5, {}, 0))).toContain('2.5 Days');
      expect(renderToStaticMarkup(daysCol.render(5, {}, 0))).toContain('badge-soft-info');
    });

    it('formats percentages with optional plus sign and badge', () => {
      const pctCol = makePercentColumn({ showPlus: true, asBadge: true });
      const html = renderToStaticMarkup(pctCol.render(7.5, {}, 0));
      expect(html).toContain('+7.50%');
      expect(html).toContain('badge-soft-primary');
    });
  });

  describe('makeCodeColumn, makeBadgeColumn, makeEntityLinkColumn & makeTextMetaColumn', () => {
    it('renders codes as CodeBadge or plain monospace with copyable flag', () => {
      const badgeCode = makeCodeColumn({ key: 'code', label: 'Code' });
      expect(badgeCode.copyable).toBe(true);
      expect(renderToStaticMarkup(badgeCode.render('PAY-001', { id: 1 }, 0))).toContain('PAY-001');

      const plainLinkedCode = makeCodeColumn({
        key: 'payment_no',
        asBadge: false,
        basePath: '/payments',
      });
      const html = renderToStaticMarkup(plainLinkedCode.render('PAY-002', { id: 9 }, 0));
      expect(html).toContain('href="/payments/9"');
      expect(html).toContain('PAY-002');
    });

    it('renders categorical badges with variantMap, labelMap, and displayKey', () => {
      const col = makeBadgeColumn({
        key: 'payment_type',
        label: 'Type',
        displayKey: 'payment_type_display',
        variantMap: { VENDOR: 'info', EMPLOYEE: 'warning' },
      });
      const html = renderToStaticMarkup(
        col.render('VENDOR', { payment_type_display: 'Vendor Payment' }, 0)
      );
      expect(html).toContain('Vendor Payment');
      expect(html).toContain('badge-soft-info');
    });

    it('renders entity links and stacked 2-line metadata cells', () => {
      const linkCol = makeEntityLinkColumn({
        basePath: '/projects',
        subTextKey: 'code',
      });
      const linkHtml = renderToStaticMarkup(
        linkCol.render('Alpha Tower', { id: 3, code: 'PRJ-01' }, 0)
      );
      expect(linkHtml).toContain('href="/projects/3"');
      expect(linkHtml).toContain('Alpha Tower');
      expect(linkHtml).toContain('PRJ-01');

      const metaCol = makeTextMetaColumn({
        key: 'loan_type_name',
        label: 'Loan Type',
        getSecondary: (row) => `Interest: ${row.interest_rate}%`,
      });
      const metaHtml = renderToStaticMarkup(
        metaCol.render('Personal Loan', { interest_rate: 8.5 }, 0)
      );
      expect(metaHtml).toContain('Personal Loan');
      expect(metaHtml).toContain('Interest: 8.5%');
    });
  });

  describe('makeTextColumn, makeBooleanColumn & makeProgressColumn', () => {
    it('renders single-line text with fallbackKeys and optional truncation', () => {
      const col = makeTextColumn({
        key: 'pay_period',
        label: 'Pay Period',
        fallbackKeys: ['pay_period_details.period_name'],
        truncate: true,
        maxWidth: '180px',
      });
      const html = renderToStaticMarkup(
        col.render(undefined, { pay_period_details: { period_name: 'November 2026' } }, 0)
      );
      expect(html).toContain('November 2026');
      expect(html).toContain('text-truncate');
    });

    it('renders boolean pills and plain text mode cleanly', () => {
      const badgeBool = makeBooleanColumn({
        key: 'is_active',
        label: 'Active',
        trueLabel: 'Active',
        falseLabel: 'Inactive',
      });
      expect(renderToStaticMarkup(badgeBool.render(true, {}, 0))).toContain('Active');
      expect(renderToStaticMarkup(badgeBool.render('false', {}, 0))).toContain('badge-soft-secondary');

      const textBool = makeBooleanColumn({
        key: 'is_processed',
        label: 'Processed',
        asBadge: false,
      });
      expect(renderToStaticMarkup(textBool.render(1, {}, 0))).toContain('Yes');
      expect(renderToStaticMarkup(textBool.render(0, {}, 0))).toContain('No');
    });

    it('renders progress bars with completed/remaining captions and completion state', () => {
      const col = makeProgressColumn({
        key: 'repayment_status',
        label: 'Repayment Progress',
        completedLabel: 'Paid',
        remainingLabel: 'Remaining',
        getCompleted: (r) => r.total_paid,
        getTotal: (r) => r.loan_amount,
        getRemaining: (r) => r.remaining_balance,
      });
      const partialHtml = renderToStaticMarkup(
        col.render(undefined, { total_paid: 2500, loan_amount: 10000, remaining_balance: 7500 }, 0)
      );
      expect(partialHtml).toContain('Paid:');
      expect(partialHtml).toContain('Remaining:');
      expect(partialHtml).toContain('aria-valuenow="25"');
      expect(partialHtml).toContain('bg-primary');

      const fullHtml = renderToStaticMarkup(
        col.render(undefined, { total_paid: 10000, loan_amount: 10000, remaining_balance: 0 }, 0)
      );
      expect(fullHtml).toContain('aria-valuenow="100"');
      expect(fullHtml).toContain('bg-success');
    });

    it('renders ERP item column with name, monospace code, UOM, and empty fallback', () => {
      const col = makeItemColumn({
        uomKey: 'uom_symbol',
        subtitleKey: 'category_name',
      });
      const html = renderToStaticMarkup(
        col.render('Portland Cement', {
          item_code: 'MAT-001',
          uom_symbol: 'Bag',
          category_name: 'Civil',
        }, 0)
      );
      expect(html).toContain('Portland Cement');
      expect(html).toContain('MAT-001');
      expect(html).toContain('Bag');
      expect(html).toContain('Civil');
      expect(renderToStaticMarkup(col.render('', {}, 0))).toContain('—');
    });

    it('renders ERP audit column with actor ID or formatted date/time subline', () => {
      const byIdCol = makeAuditColumn({ byIdKey: 'created_by' });
      const byIdHtml = renderToStaticMarkup(
        byIdCol.render('Ayesha Rahman', { created_by: 'EMP-102' }, 0)
      );
      expect(byIdHtml).toContain('Ayesha Rahman');
      expect(byIdHtml).toContain('EMP-102');

      const withDateCol = makeAuditColumn({ dateKey: 'created_at' });
      const dateHtml = renderToStaticMarkup(
        withDateCol.render('Tariqul Islam', { created_at: '2026-12-01' }, 0)
      );
      expect(dateHtml).toContain('Tariqul Islam');
      expect(dateHtml).toContain('font-monospace');
      expect(renderToStaticMarkup(byIdCol.render(null, {}, 0))).toContain('—');
    });

    it('renders ERP GL account column in inline and stacked modes with custom unmapped fallback', () => {
      const inlineCol = makeAccountColumn({
        getEmptyNode: () => <span>Not mapped</span>,
      });
      const inlineHtml = renderToStaticMarkup(
        inlineCol.render('Inventory Adjustment', { gl_account_code: '5101' }, 0)
      );
      expect(inlineHtml).toContain('5101');
      expect(inlineHtml).toContain('Inventory Adjustment');
      expect(renderToStaticMarkup(inlineCol.render(null, {}, 0))).toContain('Not mapped');

      const stackedCol = makeAccountColumn({ layout: 'stacked' });
      const stackedHtml = renderToStaticMarkup(
        stackedCol.render('Cash at Bank', { gl_account_code: '1102' }, 0)
      );
      expect(stackedHtml).toContain('1102');
      expect(stackedHtml).toContain('Cash at Bank');
    });

    it('renders ERP voucher link column for both nested voucher objects and flat fields', () => {
      const objCol = makeVoucherColumn({ companyId: 7, showStatus: false });
      const objHtml = renderToStaticMarkup(
        objCol.render(undefined, { voucher: { journal_entry_id: 99, voucher_no: 'JV-0099' } }, 0)
      );
      expect(objHtml).toContain('JV-0099');
      expect(objHtml).toContain('/accounting/voucher-details/99');

      const flatCol = makeVoucherColumn({
        entryIdKey: 'journal_entry_id',
        docNoKey: 'voucher_no',
        statusKey: 'voucher_status',
      });
      const flatHtml = renderToStaticMarkup(
        flatCol.render(
          undefined,
          { journal_entry_id: 42, voucher_no: 'PV-0042', voucher_status: 'POSTED', company: 3 },
          0
        )
      );
      expect(flatHtml).toContain('PV-0042');
      expect(flatHtml).toContain('/accounting/voucher-details/42');
    });
  });
});
