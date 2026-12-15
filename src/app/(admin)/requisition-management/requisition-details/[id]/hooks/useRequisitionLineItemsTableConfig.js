import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { AppButton, IconifyIcon, defineColumn, makeTextColumn } from '@/core';
import { fmt } from '../../../requisition-list/utils/helper';

const Num = ({ v, dash = '—' }) =>
  v != null && v !== '' ? (
    <span>{Number(v).toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
  ) : (
    <span className="text-muted">{dash}</span>
  );

export const useRequisitionLineItemsTableConfig = ({
  selectionMode = null,
  selectAllRef,
  selectableCount = 0,
  allSelected = false,
  selectedLineIds = [],
  onToggleAll,
  onToggleRow,
  canViewRequisitionList = false,
  onItemHistory,
  canEdit = false,
  canAuditView = false,
  onEditItem,
  onDeleteItem,
  onViewHistory,
} = {}) => {
  const columns = useMemo(
    () => [
      ...(selectionMode
        ? [
            defineColumn({
              key: 'checkbox',
              label: (
                <div className="form-check m-0 d-flex justify-content-center">
                  <input
                    type="checkbox"
                    className="form-check-input"
                    ref={selectAllRef}
                    disabled={selectableCount === 0}
                    checked={selectableCount > 0 && allSelected}
                    onChange={(event) => onToggleAll?.(event.target.checked)}
                  />
                </div>
              ),
              width: 36,
              align: 'center',
              render: (_, item) => {
                const canSelect = selectionMode === 'po' || Boolean(item.can_add_to_summary);
                return (
                  <div
                    className="form-check m-0 d-flex justify-content-center"
                    title={
                      selectionMode === 'summary' && !canSelect
                        ? 'Already added to daily summary'
                        : undefined
                    }
                  >
                    <input
                      type="checkbox"
                      className="form-check-input"
                      disabled={!canSelect}
                      checked={selectedLineIds.includes(item.id)}
                      onChange={(event) => onToggleRow?.(item, event.target.checked)}
                    />
                  </div>
                );
              },
            }),
          ]
        : []),
      makeTextColumn({
        key: 'item_type_display',
        label: 'Requisition Item Type',
        tone: 'muted',
        size: '12',
        width: 110,
        whiteSpace: 'normal',
      }),
      makeTextColumn({
        key: 'project_work_name',
        label: 'Project Work',
        tone: 'muted',
        size: '12',
        width: 140,
        whiteSpace: 'normal',
      }),
      makeTextColumn({
        key: 'boq_item_name',
        label: 'BOQ Item',
        tone: 'muted',
        size: '12',
        width: 150,
        whiteSpace: 'normal',
      }),
      defineColumn({
        key: 'item_name',
        label: 'Item',
        width: 300,
        whiteSpace: 'normal',
        render: (value, item) => (
          <div
            className="d-flex gap-1 align-items-center justify-content-between"
            style={{ minWidth: 220 }}
          >
            <div className="d-flex flex-column align-items-start gap-1">
              <span
                className="fw-medium d-inline-flex align-items-center"
                style={{ fontSize: '0.83rem' }}
              >
                {value || '—'}
              </span>
              {item.item_sub_category && (
                <small className="d-block text-muted fs-11">{item.item_sub_category}</small>
              )}
              {item.item_category && (
                <small className="d-block text-muted fs-11">{item.item_category}</small>
              )}
              {selectionMode && selectionMode === 'summary' && !item.can_add_to_summary && (
                <Badge
                  bg="light"
                  text="success"
                  className="border border-success-subtle added-summary-badge fs-11 fw-semibold"
                >
                  Added to Summary
                </Badge>
              )}
            </div>
            {canViewRequisitionList && (
              <AppButton
                variant="soft-info"
                size="sm"
                title="Item Requisition History"
                onClick={() => onItemHistory(item)}
              >
                <IconifyIcon icon="solar:info-circle-broken" className="fs-16" />
              </AppButton>
            )}
          </div>
        ),
      }),
      // Quantity columns are kept narrow to leave room for Remarks and Actions. Their headers
      // wrap (headerWhiteSpace) — without that, TableView's nowrap header style would let the
      // label set the column's minimum width and ignore `width` entirely.
      //
      // Each width is sized so its header lands on exactly two lines: the widest of the two
      // wrapped lines has to fit in `width` minus 8px of table-sm cell padding. The comment
      // above each one records the intended break.
      defineColumn({
        key: 'boq_planned_quantity',
        label: 'Budget Quantity',
        align: 'end',
        // "Budget" / "Quantity"
        width: 80,
        headerWhiteSpace: 'normal',
        render: (value, item) => (
          <small className="text-muted">
            <Num v={value} />
            {value != null && item.unit_symbol && (
              <span className="ms-1 fs-11">{item.unit_symbol}</span>
            )}
          </small>
        ),
      }),
      defineColumn({
        key: 'requisition_quantity',
        label: 'Requisition Quantity',
        align: 'end',
        // "Requisition" / "Quantity"
        width: 95,
        headerWhiteSpace: 'normal',
        render: (value, item) => (
          <span className={`fw-medium ${item.is_over_budget ? 'text-danger' : ''}`}>
            {value}
            {item.unit_symbol && (
              <span className="text-muted ms-1 fs-11">{item.unit_symbol}</span>
            )}
            {item.is_over_budget && (
              <IconifyIcon
                icon="solar:danger-triangle-bold"
                className="text-danger ms-1"
                title={`Over budget${
                  item.over_budget_by != null ? ` by ${item.over_budget_by}` : ''
                }`}
              />
            )}
            {/* Set only once a signatory changed the quantity this round. */}
            {item.requested_quantity != null &&
              Number(item.requested_quantity) !== Number(value) && (
                <small
                  className="d-block text-warning fw-normal fs-11"
                  title="Adjusted by a signatory during approval"
                >
                  of <Num v={item.requested_quantity} /> requested
                </small>
              )}
          </span>
        ),
      }),
      defineColumn({
        key: 'total_committed_quantity_on_requisition_date',
        label: 'Total Committed Quantity',
        align: 'center',
        // "Total Committed" / "Quantity"
        width: 120,
        whiteSpace: 'normal',
        headerWhiteSpace: 'normal',
        render: (value, item) => (
          <small className="text-muted">
            <Num v={value} />
            {value != null && item.unit_symbol && (
              <span className="ms-1 fs-11">{item.unit_symbol}</span>
            )}
          </small>
        ),
      }),
      defineColumn({
        key: 'remaining_quantity_on_requisition_date',
        label: 'Remaining Quantity on Requisition Date',
        align: 'center',
        // "Remaining Quantity" / "on Requisition Date"
        width: 145,
        whiteSpace: 'normal',
        headerWhiteSpace: 'normal',
        render: (value, item) => (
          <small className="text-muted">
            <Num v={value} />
            {value != null && item.unit_symbol && (
              <span className="ms-1 fs-11">{item.unit_symbol}</span>
            )}
          </small>
        ),
      }),
      defineColumn({
        key: 'unit_price',
        label: 'Unit Price',
        align: 'end',
        width: 90,
        render: (value) => <small>{fmt(value)}</small>,
      }),
      defineColumn({
        key: 'line_total',
        label: 'Total',
        align: 'end',
        width: 100,
        render: (value) => <span className="fw-semibold">{fmt(value)}</span>,
      }),
      makeTextColumn({
        key: 'requisition_remarks',
        label: 'Remarks',
        tone: 'muted',
        size: '12',
        width: 260,
        whiteSpace: 'normal',
      }),
    ],
    [
      selectionMode,
      selectAllRef,
      selectableCount,
      allSelected,
      selectedLineIds,
      onToggleAll,
      onToggleRow,
      canViewRequisitionList,
      onItemHistory,
    ]
  );

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        visible: canEdit,
        onClick: onEditItem,
      },
      {
        key: 'delete',
        visible: canEdit,
        onClick: onDeleteItem,
      },
      {
        key: 'history',
        visible: canAuditView,
        onClick: onViewHistory,
      },
    ],
    [canEdit, canAuditView, onEditItem, onDeleteItem, onViewHistory]
  );

  return { columns, actions };
};

export default useRequisitionLineItemsTableConfig;
