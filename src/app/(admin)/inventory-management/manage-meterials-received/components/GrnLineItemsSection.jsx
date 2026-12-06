'use client';

import { useMemo, useState } from 'react';
import { Card, CardBody, CardHeader } from 'react-bootstrap';
import {
  ActionConfirmModal,
  HistoryViewModal,
  ModelHistoryButton,
  RecordHistoryModal,
  TableView,
  applyServerErrors,
  guideAnchor,
  showToast,
  useModal,
} from '@/core';
import { grnApi } from '../utils/grnApi';
import { useGrnLineItemsTableConfig } from '../hooks/useGrnLineItemsTableConfig';
import GrnLineEditorModal from '../modals/GrnLineEditorModal';

export function GrnLineItemsSection({
  grnId,
  lineItems = [],
  isDraft = false,
  can = {},
  loadDetails,
}) {
  const [selectedLine, setSelectedLine] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const editLineModal = useModal();
  const deleteLineModal = useModal();
  const lineHistoryModal = useModal();
  const lineModelHistoryModal = useModal();

  const { columns } = useGrnLineItemsTableConfig();

  const handleSaveLine = async (payload, form) => {
    if (!selectedLine?.id) return;
    setSubmitting(true);
    try {
      await grnApi.updateLineItem(grnId, selectedLine.id, payload);
      showToast('Line item updated successfully.', 'success');
      editLineModal.hide();
      setSelectedLine(null);
      await loadDetails?.();
    } catch (err) {
      const mapped = form?.setError ? applyServerErrors(err, form.setError) : false;
      if (!mapped) {
        showToast(err?.message || 'Failed to update line item.', 'danger');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLineConfirm = async () => {
    if (!selectedLine?.id) return;
    setSubmitting(true);
    try {
      await grnApi.deleteLineItem(grnId, selectedLine.id);
      showToast('Line item deleted successfully.', 'success');
      deleteLineModal.hide();
      setSelectedLine(null);
      await loadDetails?.();
    } catch (err) {
      showToast(err?.message || 'Failed to delete line item.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const actions = useMemo(() => {
    const list = [];
    if (isDraft && can?.update) {
      list.push(
        {
          key: 'edit',
          label: 'Edit Line Item',
          icon: 'solar:pen-2-broken',
          variant: 'soft-warning',
          onClick: (row) => {
            setSelectedLine(row);
            editLineModal.show();
          },
        },
        {
          key: 'delete',
          label: 'Delete Line Item',
          icon: 'solar:trash-bin-trash-broken',
          variant: 'soft-danger',
          onClick: (row) => {
            setSelectedLine(row);
            deleteLineModal.show();
          },
        }
      );
    }
    if (can?.auditView) {
      list.push({
        key: 'history',
        label: 'View Line History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        onClick: (row) => {
          setSelectedLine(row);
          lineHistoryModal.show();
        },
      });
    }
    return list;
  }, [isDraft, can?.update, can?.auditView, editLineModal, deleteLineModal, lineHistoryModal]);

  return (
    <>
      <Card {...guideAnchor('manage-meterials-received/detail.lines')}>
        <CardHeader className="py-2 border-bottom d-flex align-items-center justify-content-between">
          <h6 className="mb-0">Line Items</h6>
          <ModelHistoryButton
            show={Boolean(can?.auditView)}
            onClick={lineModelHistoryModal.show}
          />
        </CardHeader>
        <CardBody className="p-0">
          <TableView
            data={lineItems}
            columns={columns}
            actions={actions}
            showSerial={false}
            bordered
            emptyText="No line items found."
          />
        </CardBody>
      </Card>

      <GrnLineEditorModal
        show={editLineModal.open}
        onHide={() => {
          if (!submitting) {
            editLineModal.hide();
            setSelectedLine(null);
          }
        }}
        lineItem={selectedLine}
        onSubmit={handleSaveLine}
        submitting={submitting}
      />

      <ActionConfirmModal
        show={deleteLineModal.open}
        onHide={() => {
          if (!submitting) {
            deleteLineModal.hide();
            setSelectedLine(null);
          }
        }}
        onConfirm={handleDeleteLineConfirm}
        actionName="Delete"
        variant="danger"
        message="Are you sure you want to delete this line item from the GRN?"
        submitting={submitting}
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
