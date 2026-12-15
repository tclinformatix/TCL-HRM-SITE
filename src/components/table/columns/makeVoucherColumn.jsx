import React from 'react';
import VoucherLink from '@/core/components/ui/VoucherLink';
import { defineColumn, resolveNestedPath } from './utils';

/**
 * Standardized Voucher Link column factory wrapping `@/core`'s unified `VoucherLink`.
 * Supports both HRM/Payroll nested voucher objects (`voucher`) and ERP flat fields
 * (`entryIdKey`, `docNoKey`, `statusKey`).
 */
export const makeVoucherColumn = ({
  key = 'voucher',
  label = 'Voucher',
  align = 'start',
  entryIdKey,
  docNoKey,
  statusKey,
  companyId,
  getCompanyId,
  showStatus = true,
  emptyLabel = '—',
  newTab,
  getVoucher,
  getValue,
  ...colOverrides
} = {}) =>
  defineColumn(
    {
      key,
      label,
      align,
      getValue,
      render: (val, row) => {
        const resolvedCompany =
          typeof getCompanyId === 'function' ? getCompanyId(row) : companyId ?? row?.company;

        if (entryIdKey || docNoKey) {
          const entryId = entryIdKey ? resolveNestedPath(row, entryIdKey) : undefined;
          const docNo = docNoKey ? resolveNestedPath(row, docNoKey) : val;
          const status = statusKey ? resolveNestedPath(row, statusKey) : undefined;
          return (
            <VoucherLink
              entryId={entryId}
              docNo={docNo}
              status={status}
              company={resolvedCompany}
              showStatus={showStatus}
              emptyLabel={emptyLabel}
              newTab={newTab}
            />
          );
        }

        const voucherObj =
          typeof getVoucher === 'function'
            ? getVoucher(row, val)
            : val && typeof val === 'object'
              ? val
              : row?.voucher;

        return (
          <VoucherLink
            voucher={voucherObj}
            companyId={resolvedCompany}
            showStatus={showStatus}
            emptyLabel={emptyLabel}
            newTab={newTab}
          />
        );
      },
    },
    colOverrides
  );

export default makeVoucherColumn;
