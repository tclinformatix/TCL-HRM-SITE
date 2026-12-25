import { useMemo } from 'react';
import { defineColumn, makeStatusColumn } from '@/core';

export const useUomConversionTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'from_uom_name',
        label: 'From UOM',
        underlineOnHover: true,
        width: 180,
        render: (value, row) => (
          <div className="text-wrap fw-semibold text-dark" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            {value || '—'}{' '}
            {row.from_uom_symbol ? (
              <span className="text-muted font-monospace fs-12">({row.from_uom_symbol})</span>
            ) : null}
          </div>
        ),
      }),
      defineColumn({
        key: 'to_uom_name',
        label: 'To UOM',
        width: 180,
        render: (value, row) => (
          <div className="text-wrap text-dark" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            {value || '—'}{' '}
            {row.to_uom_symbol ? (
              <span className="text-muted font-monospace fs-12">({row.to_uom_symbol})</span>
            ) : null}
          </div>
        ),
      }),
      defineColumn({
        key: 'conversion_type_display',
        label: 'Conversion Type',
        width: 140,
        render: (value, row) => (
          <div className="text-wrap text-muted" style={{ whiteSpace: 'normal', minWidth: '140px' }}>
            {value || row.conversion_type || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'details',
        label: 'Factor / Formula Details',
        width: 260,
        render: (_, row) => {
          if (row.conversion_type === 'FACTOR') {
            const numFactor = parseFloat(row.factor);
            return (
              <div className="text-wrap text-dark fw-medium" style={{ whiteSpace: 'normal', minWidth: '240px' }}>
                Factor:{' '}
                <span className="font-monospace text-primary">
                  {Number.isNaN(numFactor) ? row.factor : numFactor}
                </span>
              </div>
            );
          }
          if (row.conversion_type === 'FORMULA') {
            return (
              <div className="text-wrap fs-13 text-muted" style={{ whiteSpace: 'normal', minWidth: '240px' }}>
                <div>
                  Formula: <span className="font-monospace text-dark fw-medium">{row.formula || '—'}</span>
                </div>
                <div>
                  Inverse:{' '}
                  <span className="font-monospace text-dark fw-medium">{row.inverse_formula || '—'}</span>
                </div>
              </div>
            );
          }
          return <span className="text-muted">—</span>;
        },
      }),
      makeStatusColumn({
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 100,
        displayKey: null,
        getValue: (row) => (row?.is_active ? 'Active' : 'Inactive'),
      }),
    ],
    []
  );

  return { columns };
};

export default useUomConversionTableConfig;
