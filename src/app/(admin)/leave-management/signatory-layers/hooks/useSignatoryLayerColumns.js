import React, { useMemo } from 'react';
import {
  AppBadge,
  IconifyIcon,
  defineColumn,
  makeBadgeColumn,
  makeDateColumn,
} from '@/core';

/**
 * Pure column definition factory for Signatory Layers rows within policy accordion.
 *
 * @param {object} [options]
 * @param {Function} [options.onOpenSignatoriesModal] - Callback to view all signatories in a modal
 */
export function buildSignatoryLayerColumns({ onOpenSignatoriesModal } = {}) {
  return [
    makeBadgeColumn({
      key: 'signatory_layer',
      label: 'Layer',
      variant: 'primary',
      getValue: (row, value) => `Layer ${value ?? row?.signatory_layer ?? 1}`,
    }),
    defineColumn({
      key: 'signatory_department',
      label: 'Signatory Department',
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
    }),
    defineColumn({
      key: 'signatories',
      label: 'Signatories',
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
              className="d-inline-flex align-items-center gap-2 py-1.5 px-3 rounded-2 bg-body-tertiary text-body border fs-12 cursor-pointer text-start"
              onClick={(e) => {
                e.stopPropagation();
                onOpenSignatoriesModal?.(row);
              }}
              title="Click to view all signatories"
            >
              <IconifyIcon icon="solar:user-broken" className="fs-13 text-primary" />
              <span
                className="fw-medium text-body-emphasis text-truncate"
                style={{ maxWidth: '180px' }}
              >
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
    }),
    makeDateColumn({
      key: 'created_at',
      label: 'Created At',
      getValue: (row, value) => value || row?.created_at,
    }),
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
