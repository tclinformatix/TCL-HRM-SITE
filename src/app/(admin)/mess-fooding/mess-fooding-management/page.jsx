'use client';

import React, { useMemo, useState, useCallback, useEffect } from 'react';
import {
  useCrudList,
  CrudListPage,
  useModal,
  useRowSelection,
  makeSelectionColumn,
  AppButton,
  formatCurrency,
} from '@/core';
import useModulePermissions from '@/hooks/useModulePermissions';
import { MESS_FOODING_MANAGEMENT_CONFIG } from './config/module.config';
import { messFoodingManagementApi } from './utils/messFoodingManagementApi';
import { useMessFoodingManagementTableConfig } from './hooks/useMessFoodingManagementTableConfig';
import { guideAnchor } from '@/guidance/anchor';
import CreateMessFoodingHeaderModal from './modals/CreateMessFoodingHeaderModal';
import BulkActionModal from '@/components/modals/BulkActionModal';
import ExportDropdown from '@/components/ui/ExportDropdown';
import MessFoodingSummaryExportModal from './modals/MessFoodingSummaryExportModal';
import { buildHeaderBulkActionConfig } from './config/bulkAction.config';

/**
 * Mess Fooding Management List Page
 *
 * Implemented with universal CrudListPage (Archetype A):
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel with location, pay period, and status filters
 * - SmartTableSection with financial KPI columns & listActions from module.config.js
 * - Multi-select headers for Bulk Submit and Bulk Finalize when pay period filter is active
 * - Integrated CreateModal with autonomous company handling and automatic redirect to [id] details page
 */
export default function MessFoodingManagementPage() {
  const crud = useCrudList(MESS_FOODING_MANAGEMENT_CONFIG, messFoodingManagementApi);
  const { columns } = useMessFoodingManagementTableConfig({
    basePath: MESS_FOODING_MANAGEMENT_CONFIG.basePath,
  });

  // Multi-select → Bulk Submit / Bulk Finalize
  const can = crud.can || {};
  const canBulk = Boolean(can.submit || can.finalize);
  const { can: exportPerms } = useModulePermissions(
    MESS_FOODING_MANAGEMENT_CONFIG.featureName,
    ['export']
  );
  const canExport = Boolean(exportPerms?.export);
  const payPeriodId = crud.activeFilters?.pay_period_id;

  const tableRows = useMemo(
    () => (crud.records || []).map((row) => ({ ...row, id: row.id || row.pk })),
    [crud.records]
  );

  const isBulkEligible = useCallback(
    (row) => Boolean((can.submit && row.can_submit) || (can.finalize && row.can_finalize)),
    [can.submit, can.finalize]
  );

  const selection = useRowSelection(tableRows, isBulkEligible);
  const submitRows = useMemo(
    () => selection.validRows.filter((row) => row.can_submit),
    [selection.validRows]
  );
  const finalizeRows = useMemo(
    () => selection.validRows.filter((row) => row.can_finalize),
    [selection.validRows]
  );

  const bulkActionModal = useModal();
  const summaryExportModal = useModal();
  const [bulkAction, setBulkAction] = useState('submit');
  const openBulkAction = (action) => {
    setBulkAction(action);
    bulkActionModal.show();
  };

  const payPeriodLabel = useMemo(() => {
    if (!payPeriodId) return '';
    const fromRows = (crud.records || []).find((row) => row.pay_period_name)?.pay_period_name;
    if (fromRows) return fromRows;
    const field = (crud.filterFields || []).find((f) => f.queryParamKey === 'pay_period_id');
    const option = (field?.options || []).find((o) => String(o.value) === String(payPeriodId));
    return option?.label || '';
  }, [payPeriodId, crud.records, crud.filterFields]);

  // Leaving the pay period filter clears selection mode
  const { active: selectionActive, toggle: toggleSelection } = selection;
  useEffect(() => {
    if (!payPeriodId && selectionActive) toggleSelection();
  }, [payPeriodId, selectionActive, toggleSelection]);

  const tableColumns = useMemo(
    () =>
      selection.filterColumns([
        makeSelectionColumn(selection, {
          ineligibleTitle: 'Only draft headers can be submitted and submitted headers finalized.',
        }),
        ...columns,
      ]),
    [columns, selection]
  );

  const moreThanOnePage = Number(crud.pagination?.totalRecords || 0) > tableRows.length;

  const searchActions =
    crud.company && (canBulk || (canExport && payPeriodId)) ? (
      <div className="d-flex align-items-center gap-2">
        {canExport && payPeriodId && (
          <ExportDropdown
            can={{ export: true, excel_export: false }}
            label="Export"
            onExport={() => summaryExportModal.show()}
          />
        )}
        {canBulk && (
          <AppButton
            variant={selection.active ? 'danger' : 'outline-primary'}
            icon={
              selection.active
                ? 'solar:close-circle-broken'
                : 'solar:checklist-minimalistic-broken'
            }
            onClick={selection.toggle}
            disabled={!selection.active && !payPeriodId}
            title={!payPeriodId ? 'Filter by a pay period to select its headers' : undefined}
            {...guideAnchor('mess-fooding-management.list.multi_select')}
          >
            {selection.active ? 'Cancel Selection' : 'Multi-Select'}
          </AppButton>
        )}
      </div>
    ) : null;

  const bulkActionsSection = selection.active ? (
    <div className="d-flex align-items-center gap-2 flex-wrap">
      <span className="fs-13 text-muted">
        {selection.validIds.length} header{selection.validIds.length === 1 ? '' : 's'} selected
        {moreThanOnePage && ' (this page only — increase the page size to select more)'}
      </span>
      {can.submit && (
        <AppButton
          variant="primary"
          size="sm"
          icon="solar:upload-square-broken"
          onClick={() => openBulkAction('submit')}
          disabled={!submitRows.length}
        >
          Bulk Submit ({submitRows.length})
        </AppButton>
      )}
      {can.finalize && (
        <AppButton
          variant="success"
          size="sm"
          icon="solar:check-circle-broken"
          onClick={() => openBulkAction('finalize')}
          disabled={!finalizeRows.length}
        >
          Bulk Finalize ({finalizeRows.length})
        </AppButton>
      )}
    </div>
  ) : null;

  // Footer: the label spans the serial column and every column before the money ones, then one
  // cell per money column, then an empty cell under Actions.
  const totals = crud.rawData?.totals ?? crud.pagination?.totals ?? null;
  const footerCells = useMemo(() => {
    if (!totals) return null;
    const moneyStart = tableColumns.findIndex((col) => col.key === 'total_disbursed');
    if (moneyStart === -1) return null;
    return [
      { content: <span className="fw-bold">Total</span>, colSpan: moneyStart + 1, align: 'end' },
      ...['total_disbursed', 'total_collectable', 'total_collected'].map((key) => ({
        content: <span className="fw-bold">{formatCurrency(totals[key] ?? 0)}</span>,
        align: 'end',
      })),
      {
        content: <span className="fw-bold text-primary">{formatCurrency(totals.net_balance ?? 0)}</span>,
        align: 'end',
      },
      { content: null },
    ];
  }, [totals, tableColumns]);

  return (
    <CrudListPage
      crud={crud}
      columns={tableColumns}
      CreateModal={CreateMessFoodingHeaderModal}
      tableProps={{
        data: tableRows,
        searchActions,
        bulkActionsSection,
        footerCells,
      }}
    >
      <BulkActionModal
        show={bulkActionModal.open}
        onHide={bulkActionModal.hide}
        action={bulkAction}
        selectedRows={bulkAction === 'finalize' ? finalizeRows : submitRows}
        {...buildHeaderBulkActionConfig({
          action: bulkAction,
          rows: bulkAction === 'finalize' ? finalizeRows : submitRows,
          companyId: crud.company,
        })}
        onSuccess={() => {
          selection.clear();
          crud.refetch();
        }}
      />

      <MessFoodingSummaryExportModal
        show={summaryExportModal.open}
        onHide={summaryExportModal.hide}
        company={crud.company}
        payPeriodId={payPeriodId}
        payPeriodLabel={payPeriodLabel}
      />
    </CrudListPage>
  );
}
