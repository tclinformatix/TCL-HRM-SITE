import { useMemo } from 'react';
import {
  makeAccountColumn,
  makeBadgeColumn,
  makeCodeColumn,
  makePercentColumn,
  makeStatusColumn,
  makeTextColumn,
} from '@/core';

const TYPE_BADGE = {
  VAT_INPUT: 'success',
  WITHHOLDING_AIT: 'warning',
  OTHER: 'secondary',
};

export const useTaxCodeTableConfig = () => {
  const columns = useMemo(
    () => [
      makeCodeColumn({
        key: 'code',
        label: 'Code',
        asBadge: false,
        copyable: false,
      }),
      makeTextColumn({
        key: 'name',
        label: 'Name',
        weight: 'semibold',
        tone: 'emphasis',
      }),
      makeBadgeColumn({
        key: 'tax_type',
        label: 'Type',
        align: 'start',
        variantMap: TYPE_BADGE,
        variant: 'secondary',
        displayKey: 'tax_type_display',
        badgeClassName: 'px-2 py-1 fs-12 fw-medium',
      }),
      makePercentColumn({
        key: 'rate',
        label: 'Rate',
        align: 'start',
      }),
      makeAccountColumn({
        key: 'gl_account',
        label: 'GL Account',
        codeKey: 'gl_account_code',
        nameKey: 'gl_account_name',
      }),
      makeStatusColumn({
        key: 'is_active',
        label: 'Status',
        align: 'start',
        displayKey: null,
        getValue: (r) => (r.is_active ? 'active' : 'inactive'),
      }),
    ],
    []
  );

  const actions = useMemo(() => ['edit', 'delete'], []);

  return { columns, actions };
};

export default useTaxCodeTableConfig;
