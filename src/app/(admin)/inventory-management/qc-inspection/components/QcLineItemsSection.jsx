'use client';

import { useMemo, useState } from 'react';
import { Card, CardBody, CardHeader } from 'react-bootstrap';
import {
  AppButton,
  HistoryViewModal,
  ModelHistoryButton,
  RecordHistoryModal,
  TableSearch,
  TableView,
  guideAnchor,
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

  const actions = useMemo(() => {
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

  const isDraft = status === 'DRAFT';

  return (
    <>
      <Card className="border mb-3" {...guideAnchor('qc-inspection/detail.lines')}>
        <CardHeader className="py-2 bg-light border-bottom">
          <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <h6 className="mb-0 fw-semibold text-dark">Line Items</h6>
            <div className="d-flex align-items-center gap-2 flex-wrap ms-auto">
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
            </div>
          </div>
        </CardHeader>
        <CardBody className="p-0">
          <TableView
            data={filteredLineItems}
            columns={columns}
            actions={actions}
            showSerial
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
