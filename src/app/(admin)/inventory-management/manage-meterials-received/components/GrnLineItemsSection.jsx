'use client';

import { useCallback, useMemo, useState } from 'react';
import {
  CrudDocumentLinesSection,
  HistoryViewModal,
  ModelHistoryButton,
  RecordHistoryModal,
  showToast,
  sumMoney,
  useModal,
} from '@/core';
import { grnApi } from '../utils/grnApi';
import { useGrnLineItemsTableConfig } from '../hooks/useGrnLineItemsTableConfig';
import GrnLineEditorModal from '../modals/GrnLineEditorModal';

function GrnLineModalAdapter({ record, line, ...props }) {
  return <GrnLineEditorModal {...props} lineItem={record || line || null} />;
}

export function GrnLineItemsSection({
  grnId,
  lineItems = [],
  isDraft = false,
  can = {},
  loadDetails,
}) {
  const [selectedLine, setSelectedLine] = useState(null);
  const lineHistoryModal = useModal();
  const lineModelHistoryModal = useModal();

  const { columns } = useGrnLineItemsTableConfig();
  const isEditable = Boolean(isDraft && can?.update);

  const handleEditLine = useCallback(
    async (line, payload) => {
      if (!line?.id) return;
      await grnApi.updateLineItem(grnId, line.id, payload);
      showToast('Line item updated successfully.', 'success');
      await loadDetails?.();
    },
    [grnId, loadDetails]
  );

  const handleDeleteLine = useCallback(
    async (line) => {
      if (!line?.id) return;
      await grnApi.deleteLineItem(grnId, line.id);
      showToast('Line item deleted successfully.', 'success');
      await loadDetails?.();
    },
    [grnId, loadDetails]
  );

  const extraRowActions = useMemo(() => {
    if (!can?.auditView) return [];
    return [
      {
        key: 'history',
        label: 'View Line History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        onClick: (row) => {
          setSelectedLine(row);
          lineHistoryModal.show();
        },
      },
    ];
  }, [can?.auditView, lineHistoryModal]);

  const linesTotal = useMemo(
    () =>
      sumMoney(
        lineItems,
        2,
        (l) => l?.total_landed_cost ?? l?.line_total ?? l?.total_cost ?? 0
      ),
    [lineItems]
  );

  return (
    <>
      <CrudDocumentLinesSection
        mode="modal"
        title="Line Items"
        titleIcon="solar:box-broken"
        lines={lineItems}
        columns={columns}
        readOnly={!isEditable}
        canAdd={false}
        canEdit={isEditable}
        canDelete={isEditable}
        showSerial={false}
        emptyText="No line items found."
        EditModal={GrnLineModalAdapter}
        onEditLine={handleEditLine}
        onDeleteLine={handleDeleteLine}
        deleteConfirmTitle="Delete GRN Line Item"
        deleteConfirmMessage="Are you sure you want to delete this line item from the GRN?"
        extraRowActions={extraRowActions}
        totals={linesTotal > 0 ? { subtotal: linesTotal, grandTotal: linesTotal } : null}
        totalsProps={{
          subtotalLabel: 'Lines Landed Cost',
          totalLabel: 'Total GRN Lines Value',
        }}
        headerActions={
          <ModelHistoryButton
            show={Boolean(can?.auditView)}
            onClick={lineModelHistoryModal.show}
          />
        }
        guideId="manage-meterials-received/detail.lines"
      />

      <RecordHistoryModal
        show={lineHistoryModal.open}
        onHide={() => {
          lineHistoryModal.hide();
          setSelectedLine(null);
        }}
        fetchData={() => grnApi.getLineHistory(selectedLine?.id)}
        modelName={`Line Item: ${selectedLine?.item_name || ''}`}
      />

      <HistoryViewModal
        show={lineModelHistoryModal.open}
        onHide={lineModelHistoryModal.hide}
        fetchData={grnApi.getLineModelHistory}
        modelName="GRN Line Items"
      />
    </>
  );
}

export default GrnLineItemsSection;
