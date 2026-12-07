import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import {
  StatusBadge,
  defineColumn,
  makeCodeColumn,
  makeCurrencyColumn,
  makeTextColumn,
} from '@/core';
import { balanceText, money } from '../utils/helper';

export function useCustomerTableConfig() {
  const columns = useMemo(
    () => [
      makeCodeColumn({
        key: 'customer_code',
        label: 'Code',
        width: 130,
      }),
      defineColumn({
        key: 'customer_name',
        label: 'Customer',
        width: 260,
        underlineOnHover: true,
        render: (value, record) => (
          <div>
            <div className="fw-semibold text-dark d-flex align-items-center gap-1 flex-wrap">
              {value}
              {record?.credit_hold && (
                <Badge bg="soft-danger" className="text-danger fs-11">
                  Credit hold
                </Badge>
              )}
            </div>
            <div className="text-muted fs-12">
              {record?.customer_type_display}
              {record?.customer_group_name
                ? ` · ${record.customer_group_name}`
                : ''}
            </div>
          </div>
        ),
      }),
      makeTextColumn({ key: 'contact_no', label: 'Phone', width: 130 }),
      makeTextColumn({
        key: 'payment_term_name',
        label: 'Terms',
        width: 120,
      }),
      makeTextColumn({
        key: 'salesperson_name',
        label: 'Salesperson',
        width: 160,
      }),
      makeCurrencyColumn({
        key: 'credit_limit',
        label: 'Credit Limit',
        width: 130,
        render: (value) => (
          <span className="font-monospace">{money(value)}</span>
        ),
      }),
      defineColumn({
        key: 'balance',
        label: 'Balance',
        width: 140,
        align: 'end',
        render: (value, record) => {
          const over = Number(value || 0) > Number(record?.credit_limit || 0);
          return (
            <span
              className={`font-monospace ${over ? 'text-danger fw-semibold' : ''}`}
            >
              {balanceText(value)}
            </span>
          );
        },
      }),
      defineColumn({
        key: 'is_active',
        label: 'Status',
        width: 100,
        align: 'center',
        render: (value) => <StatusBadge value={value} />,
      }),
    ],
    []
  );

  return { columns };
}

export default useCustomerTableConfig;
