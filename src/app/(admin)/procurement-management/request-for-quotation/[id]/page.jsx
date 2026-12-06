'use client';

import { useCallback, useMemo, useState } from 'react';
import { Card, CardBody, Col, Row } from 'react-bootstrap';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  CrudDetailsPage,
  FEATURE_KEYS,
  IconifyIcon,
  PERMISSIONS,
  guideAnchor,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import TableView from '@/components/table/TableView';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import { RFQ_CONFIG } from '../config/module.config';
import { RFQ_DETAIL_CONFIG, buildRfqSections } from '../config/detail.config';
import { rfqApi } from '../utils/rfqApi';
import { useRfqDetailTableConfig } from '../hooks/useRfqDetailTableConfig';
import EditRfqModal from '../modals/EditRfqModal';

export default function RfqDetailsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const companyId = searchParams.get('company_id') || '';

  const { can } = useFeaturePermissions(FEATURE_KEYS.REQUEST_FOR_QUOTATION, [
    PERMISSIONS.VIEW,
    PERMISSIONS.UPDATE,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.AUDIT_VIEW_MODEL,
  ]);

  const lineItemCan = useMemo(
    () => ({
      view: Boolean(can?.view),
      create: Boolean(can?.update),
      update: Boolean(can?.update),
      delete: Boolean(can?.update),
      auditView: Boolean(can?.auditView),
      auditViewModel: Boolean(can?.auditViewModel),
    }),
    [can]
  );

  const lineItemHistoryModal = useModal();
  const lineItemModelHistoryModal = useModal();
  const [historyLineItemId, setHistoryLineItemId] = useState(null);
  const [editingLineId, setEditingLineId] = useState(null);
  const [editLineQty, setEditLineQty] = useState('');
  const [editLineDesc, setEditLineDesc] = useState('');
  const [lineSubmitting, setLineSubmitting] = useState(false);

  const handleStartEditLine = useCallback((item) => {
    setEditingLineId(item.id);
    setEditLineQty(String(item.quantity || ''));
    setEditLineDesc(item.description || '');
  }, []);

  const handleCancelEditLine = useCallback(() => {
    setEditingLineId(null);
    setEditLineQty('');
    setEditLineDesc('');
  }, []);

  const handleOpenSupplierQuotation = useCallback(
    (quotationPk, activeCompanyId) => {
      if (!quotationPk) return;
      router.push(
        `/procurement-management/supplier-quotation/${quotationPk}?company_id=${activeCompanyId}`
      );
    },
    [router]
  );

  const sections = useCallback(
    (record) => {
      const activeCompanyId =
        companyId || record?.company_id || record?.company || '';
      return buildRfqSections({
        activeCompanyId,
        onOpenSupplierQuotation: handleOpenSupplierQuotation,
      })(record);
    },
    [companyId, handleOpenSupplierQuotation]
  );

  return (
    <CrudDetailsPage
      config={RFQ_CONFIG}
      detailsConfig={RFQ_DETAIL_CONFIG}
      api={rfqApi}
      sections={sections}
      title={(record) => (
        <span className="font-monospace">{record?.rfq_no || 'RFQ'}</span>
      )}
      subtitle={(record) => {
        const sourceDocumentCode =
          record?.raised_requisition_for_po_code ||
          (record?.po_id ? record?.po_no : record?.requisition_no);
        return record?.po_id
          ? `Source PO: ${record.po_no || '—'}`
          : `Source Requisition: ${sourceDocumentCode || '—'}`;
      }}
      EditModal={EditRfqModal}
      afterSections={({ record, reload }) => {
        if (!lineItemCan.view) return null;
        const items = record?.line_items || [];
        const canEditLines =
          Boolean(lineItemCan.update) && record?.status === 'DRAFT';

        const handleSaveLine = async (lineId) => {
          if (!editLineQty || Number(editLineQty) <= 0) {
            showToast('Quantity must be greater than zero.', 'danger');
            return;
          }
          setLineSubmitting(true);
          try {
            await rfqApi.updateLineItem(lineId, {
              quantity: Number(editLineQty).toFixed(3),
              description: editLineDesc || '',
            });
            showToast('Line item updated successfully.', 'success');
            setEditingLineId(null);
            await reload();
          } catch (err) {
            showToast(err.message || 'Failed to update line item.', 'danger');
          } finally {
            setLineSubmitting(false);
          }
        };

        return (
          <RfqLineItemsCard
            items={items}
            editingLineId={editingLineId}
            editLineQty={editLineQty}
            setEditLineQty={setEditLineQty}
            editLineDesc={editLineDesc}
            setEditLineDesc={setEditLineDesc}
            submitting={lineSubmitting}
            canEdit={canEditLines}
            can={lineItemCan}
            handleSaveLine={handleSaveLine}
            handleCancelEditLine={handleCancelEditLine}
            handleStartEditLine={handleStartEditLine}
            setHistoryLineItemId={setHistoryLineItemId}
            lineItemHistoryModal={lineItemHistoryModal}
            onOpenModelHistory={lineItemModelHistoryModal.show}
          />
        );
      }}
      extraModals={() => (
        <>
          <RecordHistoryModal
            show={lineItemHistoryModal.open && Boolean(historyLineItemId)}
            fetchData={() => rfqApi.getLineItemHistory(historyLineItemId)}
            onHide={lineItemHistoryModal.hide}
            modelName="RFQ Line Item Audit Logs"
          />
          <RecordHistoryModal
            show={lineItemModelHistoryModal.open}
            fetchData={() => rfqApi.getLineItemModelHistory()}
            onHide={lineItemModelHistoryModal.hide}
            modelName="RFQ Line Item Model Audit Logs"
          />
          <style jsx global>{`
            .selected-supplier-badge {
              background-color: rgba(var(--bs-primary-rgb), 0.1) !important;
              transition:
                background-color 0.15s ease,
                text-decoration-color 0.15s ease;
            }
            .selected-supplier-badge:hover {
              background-color: rgba(var(--bs-primary-rgb), 0.2) !important;
              text-decoration: underline;
            }
          `}</style>
        </>
      )}
    />
  );
}

function RfqLineItemsCard({
  items,
  editingLineId,
  editLineQty,
  setEditLineQty,
  editLineDesc,
  setEditLineDesc,
  submitting,
  canEdit,
  can,
  handleSaveLine,
  handleCancelEditLine,
  handleStartEditLine,
  setHistoryLineItemId,
  lineItemHistoryModal,
  onOpenModelHistory,
}) {
  const { columns, actions: tableActions } = useRfqDetailTableConfig({
    editingLineId,
    editLineQty,
    setEditLineQty,
    editLineDesc,
    setEditLineDesc,
    submitting,
    canEdit,
    can,
    handleSaveLine,
    handleCancelEditLine,
    handleStartEditLine,
    setHistoryLineItemId,
    lineItemHistoryModal,
  });

  return (
    <Row className="gy-3 mb-3" {...guideAnchor('request-for-quotation/detail.lines')}>
      <Col xs={12}>
        <Card className="border shadow-none">
          <CardBody className="p-3">
            <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
              <h5 className="card-title text-dark mb-0 fw-semibold d-flex align-items-center gap-2">
                <IconifyIcon
                  icon="solar:list-arrow-down-broken"
                  className="text-primary fs-20"
                />
                Line Items ({items.length})
              </h5>
              <ModelHistoryButton
                show={can.auditViewModel}
                size="sm"
                className="d-inline-flex align-items-center text-nowrap"
                onClick={onOpenModelHistory}
              />
            </div>
            <TableView
              data={items}
              columns={columns}
              actions={tableActions}
              showSerial={false}
              bordered
              emptyText="No line items found for this RFQ."
            />
          </CardBody>
        </Card>
      </Col>
    </Row>
  );
}
