import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { defineColumn, makeCodeColumn, makeTextColumn } from '@/core';
import {
  PRICE_LIST_STATUS_STYLE,
  describePriceListScope,
  formatDate,
} from '../utils/helper';

export function usePriceListTableConfig() {
  const columns = useMemo(
    () => [
      makeCodeColumn({
        key: 'code',
        label: 'Code',
        width: 130,
      }),
      defineColumn({
        key: 'name',
        label: 'Price List',
        width: 260,
        underlineOnHover: true,
        render: (value, record) => (
          <div>
            <div className="fw-semibold text-dark">{value}</div>
            <div className="text-muted fs-12">
              {describePriceListScope(record)}
            </div>
          </div>
        ),
      }),
      defineColumn({
        key: 'kind',
        label: 'Kind',
        width: 120,
        render: (value) => (
          <Badge bg="soft-info" className="text-info fs-12">
            {value || 'SALES'}
          </Badge>
        ),
      }),
      defineColumn({
        key: 'version',
        label: 'Version',
        width: 90,
        align: 'center',
        render: (value) => (
          <Badge bg="soft-primary" className="text-primary font-monospace">
            v{value ?? 1}
          </Badge>
        ),
      }),
      makeTextColumn({
        key: 'currency_code',
        label: 'Currency',
        width: 100,
        placeholder: 'Base',
      }),
      defineColumn({
        key: 'valid_from',
        label: 'Valid From',
        width: 125,
        render: (value) => formatDate(value),
      }),
      defineColumn({
        key: 'valid_to',
        label: 'Valid To',
        width: 125,
        render: (value) => formatDate(value),
      }),
      defineColumn({
        key: 'line_count',
        label: 'Lines',
        width: 80,
        align: 'center',
        render: (value) => (
          <span className="font-monospace fw-semibold">{value ?? 0}</span>
        ),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        width: 140,
        align: 'center',
        render: (value) => {
          const style = PRICE_LIST_STATUS_STYLE[value] || {
            bg: 'soft-secondary',
            text: 'text-secondary',
            label: value || 'Draft',
          };
          return (
            <Badge bg={style.bg} className={`${style.text} fs-12 fw-medium`}>
              {style.label}
            </Badge>
          );
        },
      }),
    ],
    []
  );

  return { columns };
}

export default usePriceListTableConfig;
