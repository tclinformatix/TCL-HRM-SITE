'use client';

import { useMemo, useState } from 'react';
import {
  CrudDocumentLinesSection,
  HistoryViewModal,
  ModelHistoryButton,
  RecordHistoryModal,
  TableSearch,
  sumMoney,
  useModal,
} from '@/core';
import { useDebitNoteLineItemsTableConfig } from '../hooks/useDebitNoteLineItemsTableConfig';
import { debitNoteApi } from '../../qc-inspection/utils/debitNoteApi';

export function DebitNoteLineItemsTable({
  lineItems = [],
  canAuditView = false,
  canAuditViewModel = false,
}) {
  const [searchText, setSearchText] = useState('');
  const [selectedLine, setSelectedLine] = useState(null);
  const lineHistoryModal = useModal();
  const lineModelHistoryModal = useModal();

  const { columns } = useDebitNoteLineItemsTableConfig();

  const extraRowActions = useMemo(() => {
    if (!canAuditView) return [];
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
  }, [canAuditView, lineHistoryModal]);

  const filteredLineItems = useMemo(() => {
    if (!searchText.trim()) return lineItems;
    const q = searchText.toLowerCase();
    return lineItems.filter((li) => {
      const matchText = (
        `${li?.item_name || ''} ${li?.item_sku || ''} ${li?.item || ''}`
      ).toLowerCase();
      const matchQty = `${li?.quantity || ''} ${li?.unit_cost || ''} ${li?.line_total || ''}`;
      return matchText.includes(q) || matchQty.includes(q);
    });
  }, [lineItems, searchText]);

  const grossTotal = useMemo(
    () => sumMoney(filteredLineItems, 3, (li) => li?.gross_amount ?? li?.line_total ?? 0),
    [filteredLineItems]
  );
  const taxTotal = useMemo(
    () => sumMoney(filteredLineItems, 3, (li) => li?.tax_amount ?? 0),
    [filteredLineItems]
  );
  const grandTotal = useMemo(
    () => sumMoney(filteredLineItems, 3, (li) => li?.line_total ?? 0),
    [filteredLineItems]
  );

  return (
    <>
      <CrudDocumentLinesSection
        mode="modal"
        title="Line Items"
        titleIcon="solar:document-text-broken"
        lines={filteredLineItems}
        columns={columns}
        readOnly={true}
        canAdd={false}
        canEdit={false}
        canDelete={false}
        showSerial={true}
        emptyText="No line items found."
        extraRowActions={extraRowActions}
        totals={
          filteredLineItems.length > 0
            ? { subtotal: grossTotal, taxTotal, grandTotal }
            : null
        }
        totalsProps={{
          decimals: 3,
          subtotalLabel: 'Gross Amount',
          taxLabel: 'Tax Amount',
          totalLabel: 'Total Debit Note Amount',
        }}
        headerActions={
          <>
            <TableSearch
              value={searchText}
              onChange={setSearchText}
              placeholder="Search line items…"
              width={280}
            />
            <ModelHistoryButton
              show={canAuditViewModel}
              onClick={lineModelHistoryModal.show}
            />
          </>
        }
        guideId="debit-note/detail.lines"
      />

      <RecordHistoryModal
        show={lineHistoryModal.open}
        onHide={() => {
          lineHistoryModal.hide();
          setSelectedLine(null);
        }}
        fetchData={() => debitNoteApi.getLineHistory(selectedLine?.id)}
        modelName={selectedLine ? `Line Item: ${selectedLine.item_name || ''}` : ''}
      />

      <HistoryViewModal
        show={lineModelHistoryModal.open}
        onHide={lineModelHistoryModal.hide}
        fetchData={debitNoteApi.getLineModelHistory}
        modelName="Debit Note Line Items"
      />
    </>
  );
}

export default DebitNoteLineItemsTable;
