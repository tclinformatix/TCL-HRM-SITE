'use client';

import { useMemo, useState } from 'react';
import { Card, CardBody, CardHeader } from 'react-bootstrap';
import {
  HistoryViewModal,
  ModelHistoryButton,
  RecordHistoryModal,
  TableSearch,
  TableView,
  guideAnchor,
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

  const actions = useMemo(() => {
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

  return (
    <>
      <Card className="border shadow-none" {...guideAnchor('debit-note/detail.lines')}>
        <CardHeader className="py-2 border-bottom">
          <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
            <h6 className="mb-0 text-dark fw-semibold">Line Items</h6>
            <div className="d-flex align-items-center gap-2 flex-wrap ms-auto">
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
            </div>
          </div>
        </CardHeader>
        <CardBody className="p-0">
          <TableView
            data={filteredLineItems}
            columns={columns}
            actions={actions}
            bordered
            emptyText="No line items found."
          />
        </CardBody>
      </Card>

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
