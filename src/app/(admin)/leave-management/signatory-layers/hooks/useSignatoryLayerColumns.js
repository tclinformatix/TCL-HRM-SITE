import React, { useMemo } from 'react';
import { formatDateText, AppBadge } from '@/core';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * Pure column definition factory for Signatory Layers rows within policy accordion.
 *
 * @param {object} [options]
 * @param {Function} [options.onOpenSignatoriesModal] - Callback to view all signatories in a modal
 */
export function buildSignatoryLayerColumns({ onOpenSignatoriesModal } = {}) {
  return [
    {
      key: 'signatory_layer',
      label: 'Layer',
      align: 'center',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (value, row) => {
        const layer = value ?? row?.signatory_layer ?? 1;
        return (
          <AppBadge variant="primary" size="sm">
            Layer {layer}
          </AppBadge>
        );
      },
    },
    {
      key: 'signatory_department',
      label: 'Signatory Department',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (value, row) => {
        const dept = row?.signatory_department || (typeof value === 'object' ? value : null);
        if (!dept?.name) {
          return (
            <AppBadge variant="secondary" size="sm" className="fw-normal">
              All Departments / Unassigned
            </AppBadge>
          );
        }
        return <span className="text-secondary fs-13">{dept.name}</span>;
      },
    },
    {
      key: 'signatories',
      label: 'Signatories',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (value, row) => {
        const signatoriesList = row?.signatories || value || [];
        const totalCount = row?.signatory_count ?? signatoriesList.length;

        if (!signatoriesList || signatoriesList.length === 0) {
          return (
            <AppBadge variant="secondary" size="sm" className="fw-normal">
              None
            </AppBadge>
          );
        }

        const firstPerson = signatoriesList[0];
        const remainingCount =
          totalCount > 1
            ? totalCount - 1
            : signatoriesList.length > 1
            ? signatoriesList.length - 1
            : 0;

        return (
          <div className="d-flex flex-wrap align-items-center gap-2">
            {/* First Signatory Info */}
            <button
              type="button"
              className="d-inline-flex align-items-center gap-2 py-1.5 px-3 rounded-2 bg-light border fs-12 cursor-pointer text-start"
              onClick={(e) => {
                e.stopPropagation();
                onOpenSignatoriesModal?.(row);
              }}
              title="Click to view all signatories"
            >
              <IconifyIcon icon="solar:user-broken" className="fs-13 text-primary" />
              <span className="fw-medium text-dark text-truncate" style={{ maxWidth: '180px' }}>
                {firstPerson.name || firstPerson.employee_id}
              </span>
              {firstPerson.designation && (
                <span className="text-muted fs-11 ms-1 d-none d-md-inline">
                  ({firstPerson.designation})
                </span>
              )}
            </button>

            {/* +N More Trigger Pill */}
            {remainingCount > 0 && (
              <button
                type="button"
                className="btn p-0 border-0 bg-transparent"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenSignatoriesModal?.(row);
                }}
                title="Click to view all signatories"
              >
                <AppBadge variant="primary" size="sm">
                  +{remainingCount} more
                </AppBadge>
              </button>
            )}
          </div>
        );
      },
    },
    {
      key: 'created_at',
      label: 'Created At',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (value, row) => {
        const dateVal = value || row?.created_at;
        return (
          <span className="text-muted fs-12 font-monospace">
            {dateVal ? formatDateText(dateVal) : '—'}
          </span>
        );
      },
    },
  ];
}

/**
 * Table columns for Step 3: Signatory Layers rows within policy accordion
 * Adheres strictly to the Actions Inheritance Protocol: returns { columns } only.
 *
 * @param {object} options
 * @param {Function} [options.onOpenSignatoriesModal] - Callback to view all signatories in a modal
 */
export const useSignatoryLayerColumns = ({ onOpenSignatoriesModal } = {}) => {
  const columns = useMemo(
    () => buildSignatoryLayerColumns({ onOpenSignatoriesModal }),
    [onOpenSignatoriesModal]
  );

  return { columns };
};

export default useSignatoryLayerColumns;
