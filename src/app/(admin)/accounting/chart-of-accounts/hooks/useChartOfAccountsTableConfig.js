import React, { useMemo } from 'react';
import { StatusBadge } from '@/core';
import { ACCOUNT_TYPE_COLORS } from '../config/form.config';

export const useChartOfAccountsTableConfig = ({
  uiPermissions = {},
  onAddChild,
  onView,
  onEdit,
  onHistory,
  onDelete,
} = {}) => {
  const treeColumns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Account Name',
        width: '35%',
        render: (val, row) => (
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span className="fw-semibold text-primary">{val}</span>
            {!row.is_active && (
              <StatusBadge value="inactive" status_display="Inactive" variant="danger" />
            )}
          </div>
        ),
      },
      {
        key: 'code',
        label: 'Code',
        width: '12%',
        isCode: true,
      },
      {
        key: 'account_type',
        label: 'Type',
        width: '12%',
        render: (val) => (
          <StatusBadge
            value={val}
            variant={ACCOUNT_TYPE_COLORS[val] || 'secondary'}
            status_display={val || 'N/A'}
          />
        ),
      },
      {
        key: 'normal_balance',
        label: 'Balance',
        width: '10%',
        render: (val) => (
          <StatusBadge
            value={val}
            variant={val === 'DEBIT' ? 'info' : 'warning'}
            status_display={val === 'DEBIT' ? 'DR' : 'CR'}
          />
        ),
      },
      {
        key: 'description',
        label: 'Description',
        width: '18%',
        render: (val) =>
          val ? (
            <span className="text-muted small">
              {val.length > 50 ? `${val.slice(0, 50)}...` : val}
            </span>
          ) : (
            <span className="text-muted">—</span>
          ),
      },
    ],
    []
  );

  const flatColumns = useMemo(
    () => [
      { key: 'code', label: 'Code', isCode: true },
      {
        key: 'name',
        label: 'Account Name',
        render: (val, row) => (
          <div>
            <div className="fw-semibold text-primary">{val}</div>
            {row.description && (
              <small className="text-muted">
                {row.description.length > 50 ? `${row.description.slice(0, 50)}...` : row.description}
              </small>
            )}
          </div>
        ),
      },
      {
        key: 'account_type',
        label: 'Type',
        render: (val) => (
          <StatusBadge
            value={val}
            variant={ACCOUNT_TYPE_COLORS[val] || 'secondary'}
            status_display={val || 'N/A'}
          />
        ),
      },
      {
        key: 'normal_balance',
        label: 'Balance',
        render: (val) => (
          <StatusBadge
            value={val}
            variant={val === 'DEBIT' ? 'info' : 'warning'}
            status_display={val === 'DEBIT' ? 'DR' : 'CR'}
          />
        ),
      },
      {
        key: 'parent_name',
        label: 'Parent',
        render: (val) =>
          val ? <small className="text-muted">{val}</small> : <span className="text-muted">—</span>,
      },
      {
        key: 'is_active',
        label: 'Status',
        render: (val) => (
          <StatusBadge
            value={val ? 'active' : 'inactive'}
            status_display={val ? 'Active' : 'Inactive'}
            variant={val ? 'success' : 'danger'}
          />
        ),
      },
    ],
    []
  );

  const rowActions = useMemo(
    () => [
      {
        key: 'add_child',
        label: 'Add Child Account',
        title: 'Add Child Account',
        icon: 'solar:add-folder-bold',
        variant: 'soft-success',
        visible: () => uiPermissions.canCreate,
        onClick: onAddChild,
      },
      {
        key: 'view',
        label: 'View Details',
        title: 'View Details',
        onClick: onView,
      },
      {
        key: 'edit',
        label: 'Edit Account',
        title: 'Edit Account',
        visible: () => uiPermissions.canUpdate,
        onClick: onEdit,
      },
      {
        key: 'history',
        label: 'Record Audit History',
        title: 'View Edit History',
        visible: () => uiPermissions.canAuditView,
        onClick: onHistory,
      },
      {
        key: 'delete',
        label: 'Delete Account',
        title: 'Delete Account',
        visible: (acc) => uiPermissions.canDelete && !acc?.has_children,
        onClick: onDelete,
      },
    ],
    [uiPermissions, onAddChild, onView, onEdit, onHistory, onDelete]
  );

  return { treeColumns, flatColumns, rowActions };
};

export default useChartOfAccountsTableConfig;
