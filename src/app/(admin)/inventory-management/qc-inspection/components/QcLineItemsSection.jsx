'use client';

import { useMemo, useState } from 'react';
import {
  AppButton,
  CrudDocumentLinesSection,
  HistoryViewModal,
  ModelHistoryButton,
  RecordHistoryModal,
  TableSearch,
  sumMoney,
  useModal,
} from '@/core';
import { useQcLineItemsTableConfig } from '../hooks/useQcLineItemsTableConfig';
import { qcApi } from '../utils/qcApi';

export function QcLineItemsSection({
  isEditing = false,
  setIsEditing = () => {},
  setLineItemsData = () => {},
  filteredLineItems = [],
  dispositionOptions = [],
  submitting = false,
  searchText = '',
  setSearchText = () => {},
  canUpdate = false,
  canAuditView = false,
  canAuditViewModel = false,
  status = '',
  handleSubmitEdit = () => {},
  handleCancelEdit = () => {},
}) {
  const [selectedLine, setSelectedLine] = useState(null);
  const lineHistoryModal = useModal();
  const lineModelHistoryModal = useModal();

  const { columns } = useQcLineItemsTableConfig({
    isEditing,
    setLineItemsData,
    dispositionOptions,
    submitting,
  });

  const extraRowActions = useMemo(() => {
    if (isEditing || !canAuditView) return [];
    return [
      {
        key: 'history',
        label: 'View Line History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        onClick: (line) => {
          setSelectedLine(line);
          lineHistoryModal.show();
        },
      },
    ];
  }, [isEditing, canAuditView, lineHistoryModal]);

  const linesTotal = useMemo(
    () => sumMoney(filteredLineItems, 3, (li) => li?.line_total ?? 0),
    [filteredLineItems]
  );

  const isDraft = status === 'DRAFT';

  return (
    <>
      <CrudDocumentLinesSection
        mode="modal"
        title="Line Items"
        titleIcon="solar:shield-check-broken"
        lines={filteredLineItems}
        columns={columns}
        readOnly={true}
        canAdd={false}
        canEdit={false}
        canDelete={false}
        showSerial={true}
        emptyText="No line items found."
        extraRowActions={extraRowActions}
        totals={linesTotal > 0 ? { subtotal: linesTotal, grandTotal: linesTotal } : null}
        totalsProps={{
          decimals: 3,
          subtotalLabel: 'Lines Subtotal',
          totalLabel: 'Total Inspected Value',
        }}
        headerActions={
          <>
            <TableSearch
              value={searchText}
              onChange={setSearchText}
              placeholder="Search by SKU, quantity, remarks…"
              width={260}
              bgClass="bg-white"
            />
            <ModelHistoryButton
              show={canAuditViewModel && !isEditing}
              size="sm"
              onClick={lineModelHistoryModal.show}
            />
            {!isEditing ? (
              isDraft &&
              canUpdate && (
                <AppButton
                  variant="soft-warning"
                  size="sm"
                  icon="solar:pen-2-broken"
                  onClick={() => setIsEditing(true)}
                >
                  Record Result
                </AppButton>
              )
            ) : (
              <>
                <AppButton
                  variant="primary"
                  size="sm"
                  icon="solar:diskette-broken"
                  loading={submitting}
                  disabled={submitting}
                  onClick={handleSubmitEdit}
                >
                  Save Result
                </AppButton>
                <AppButton
                  variant="light"
                  size="sm"
                  onClick={handleCancelEdit}
                  disabled={submitting}
                >
                  Cancel
                </AppButton>
              </>
            )}
          </>
        }
        guideId="qc-inspection/detail.lines"
      />

      <RecordHistoryModal
        show={lineHistoryModal.open}
        onHide={() => {
          lineHistoryModal.hide();
          setSelectedLine(null);
        }}
        fetchData={() => qcApi.getLineHistory(selectedLine?.id)}
        modelName={selectedLine ? `Line Item: ${selectedLine.item_name || ''}` : ''}
      />

      <HistoryViewModal
        show={lineModelHistoryModal.open}
        onHide={lineModelHistoryModal.hide}
        fetchData={qcApi.getLineModelHistory}
        modelName="QC Inspection Line Items"
      />
    </>
  );
}

export default QcLineItemsSection;
