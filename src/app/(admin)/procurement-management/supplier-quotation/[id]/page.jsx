'use client';

import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  CrudDocumentLinesSection,
  FEATURE_KEYS,
  ModelHistoryButton,
  PERMISSIONS,
  RecordHistoryModal,
  formatAmount,
  handleFormError,
  roundMoney,
  showToast,
  subMoney,
  useFeaturePermissions,
  useModal,
} from '@/core';
import { SUPPLIER_QUOTATION_CONFIG } from '../config/module.config';
import { SUPPLIER_QUOTATION_DETAIL_CONFIG } from '../config/detail.config';
import { supplierQuotationApi } from '../utils/supplierQuotationApi';
import { useSupplierQuotationDetailTableConfig } from '../hooks/useSupplierQuotationDetailTableConfig';
import EditSupplierQuotationModal from '../modals/EditSupplierQuotationModal';
import AddSupplierQuotationLineItemModal from '../components/AddSupplierQuotationLineItemModal';

export default function SupplierQuotationDetailsPage() {
  const searchParams = useSearchParams();
  const companyId = searchParams.get('company_id') || '';
  const queryClient = useQueryClient();

  const { can } = useFeaturePermissions(FEATURE_KEYS.SUPPLIER_QUOTATION, [
    PERMISSIONS.VIEW,
    PERMISSIONS.CREATE,
    PERMISSIONS.UPDATE,
    PERMISSIONS.DELETE,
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
  const addLineItemModal = useModal();
  const deleteLineItemModal = useModal();

  const [historyLineItemId, setHistoryLineItemId] = useState(null);
  const [editingLineId, setEditingLineId] = useState(null);
  const [lineItemToDeleteId, setLineItemToDeleteId] = useState(null);
  const [lineSubmitting, setLineSubmitting] = useState(false);

  const [editLineUnitPrice, setEditLineUnitPrice] = useState('');
  const [editLineNotes, setEditLineNotes] = useState('');
  const [editLineDiscountAmount, setEditLineDiscountAmount] = useState('');
  const [editLineVatPercentage, setEditLineVatPercentage] = useState('');
  const [editLineAitPercentage, setEditLineAitPercentage] = useState('');

  const handleStartEditLine = useCallback((item) => {
    setEditingLineId(item.id);
    setEditLineUnitPrice(String(item.unit_price || ''));
    setEditLineNotes(item.notes || '');
    setEditLineDiscountAmount(String(item.discount_amount || ''));
    setEditLineVatPercentage(String(item.value_added_tax_percentage || ''));
    setEditLineAitPercentage(String(item.advance_income_tax_percentage || ''));
  }, []);

  const handleCancelEditLine = useCallback(() => {
    setEditingLineId(null);
    setEditLineUnitPrice('');
    setEditLineNotes('');
    setEditLineDiscountAmount('');
    setEditLineVatPercentage('');
    setEditLineAitPercentage('');
  }, []);

  const handleDeleteLine = useCallback(
    (lineId) => {
      setLineItemToDeleteId(lineId);
      deleteLineItemModal.show();
    },
    [deleteLineItemModal]
  );

  return (
    <CrudDetailsPage
      config={SUPPLIER_QUOTATION_CONFIG}
      detailsConfig={SUPPLIER_QUOTATION_DETAIL_CONFIG}
      api={supplierQuotationApi}
      title={(record) => (
        <span className="font-monospace">
          {record?.quotation_no || 'Supplier Quotation'}
        </span>
      )}
      subtitle={(record) =>
        record?.supplier_name ? `Supplier: ${record.supplier_name}` : ''
      }
      status={(record) => record?.quotation_status}
      EditModal={EditSupplierQuotationModal}
      afterSections={({ record, reload }) => {
        if (!lineItemCan.view) return null;
        return (
          <SupplierQuotationLinesSection
            record={record}
            companyId={companyId}
            lineItemCan={lineItemCan}
            editingLineId={editingLineId}
            setEditingLineId={setEditingLineId}
            editLineUnitPrice={editLineUnitPrice}
            setEditLineUnitPrice={setEditLineUnitPrice}
            editLineNotes={editLineNotes}
            setEditLineNotes={setEditLineNotes}
            editLineDiscountAmount={editLineDiscountAmount}
            setEditLineDiscountAmount={setEditLineDiscountAmount}
            editLineVatPercentage={editLineVatPercentage}
            setEditLineVatPercentage={setEditLineVatPercentage}
            editLineAitPercentage={editLineAitPercentage}
            setEditLineAitPercentage={setEditLineAitPercentage}
            lineSubmitting={lineSubmitting}
            setLineSubmitting={setLineSubmitting}
            handleStartEditLine={handleStartEditLine}
            handleCancelEditLine={handleCancelEditLine}
            handleDeleteLine={handleDeleteLine}
            setHistoryLineItemId={setHistoryLineItemId}
            lineItemHistoryModal={lineItemHistoryModal}
            addLineItemModal={addLineItemModal}
            deleteLineItemModal={deleteLineItemModal}
            lineItemToDeleteId={lineItemToDeleteId}
            setLineItemToDeleteId={setLineItemToDeleteId}
            lineItemModelHistoryModal={lineItemModelHistoryModal}
            reload={reload}
            queryClient={queryClient}
          />
        );
      }}
      extraModals={() => (
        <>
          <RecordHistoryModal
            show={lineItemHistoryModal.open && Boolean(historyLineItemId)}
            fetchData={() =>
              supplierQuotationApi.getLineItemHistory(historyLineItemId)
            }
            onHide={() => {
              lineItemHistoryModal.hide();
              setHistoryLineItemId(null);
            }}
            modelName="Quotation Line Item Audit Logs"
          />
          <RecordHistoryModal
            show={lineItemModelHistoryModal.open}
            fetchData={() => supplierQuotationApi.getLineItemModelHistory()}
            onHide={lineItemModelHistoryModal.hide}
            modelName="Supplier Quotation Line Item Model Audit Logs"
          />
        </>
      )}
    />
  );
}

function SupplierQuotationLinesSection({
  record,
  companyId,
  lineItemCan,
  editingLineId,
  setEditingLineId,
  editLineUnitPrice,
  setEditLineUnitPrice,
  editLineNotes,
  setEditLineNotes,
  editLineDiscountAmount,
  setEditLineDiscountAmount,
  editLineVatPercentage,
  setEditLineVatPercentage,
  editLineAitPercentage,
  setEditLineAitPercentage,
  lineSubmitting,
  setLineSubmitting,
  handleStartEditLine,
  handleCancelEditLine,
  handleDeleteLine,
  setHistoryLineItemId,
  lineItemHistoryModal,
  addLineItemModal,
  deleteLineItemModal,
  lineItemToDeleteId,
  setLineItemToDeleteId,
  lineItemModelHistoryModal,
  reload,
  queryClient,
}) {
  const sqId = record?.id;
  const effectiveCompanyId =
    companyId || record?.company_id || record?.company || '';
  const rfqId =
    typeof record?.rfq === 'object'
      ? record?.rfq?.id || record?.rfq?.value
      : record?.rfq;
  const isEditableStatus = ['PENDING', 'VIEWED'].includes(
    record?.quotation_status
  );
  const canEdit = Boolean(lineItemCan.update) && isEditableStatus;
  const canDelete = Boolean(lineItemCan.delete) && isEditableStatus;

  const { data: availableRfqLineItems = [] } = useQuery({
    queryKey: [
      'supplier-quotation',
      'available-rfq-lines',
      effectiveCompanyId,
      rfqId,
      sqId,
    ],
    queryFn: async () => {
      const res = await supplierQuotationApi.getLineItemUtils({
        company_id: effectiveCompanyId,
        rfq_id: rfqId,
        supplier_quotation_id: sqId,
        rfq_lines: 'true',
      });
      return Array.isArray(res) ? res : res?.rfq_lines || [];
    },
    enabled: Boolean(sqId && rfqId && effectiveCompanyId && isEditableStatus),
    staleTime: 30 * 1000,
  });

  const handleSaveLine = async (lineId) => {
    if (!editLineUnitPrice || Number(editLineUnitPrice) < 0) {
      showToast('Unit price must be zero or positive.', 'danger');
      return;
    }
    if (
      Number(editLineVatPercentage) < 0 ||
      Number(editLineVatPercentage) > 100
    ) {
      showToast('VAT percentage must be between 0 and 100.', 'danger');
      return;
    }
    if (
      Number(editLineAitPercentage) < 0 ||
      Number(editLineAitPercentage) > 100
    ) {
      showToast('AIT percentage must be between 0 and 100.', 'danger');
      return;
    }
    if (Number(editLineDiscountAmount) < 0) {
      showToast('Discount amount must be zero or positive.', 'danger');
      return;
    }
    setLineSubmitting(true);
    try {
      await supplierQuotationApi.updateLineItem(lineId, {
        unit_price: roundMoney(editLineUnitPrice, 3).toFixed(3),
        notes: editLineNotes.trim() || '',
        discount_amount: roundMoney(editLineDiscountAmount, 3).toFixed(3),
        value_added_tax_percentage: roundMoney(editLineVatPercentage, 3).toFixed(3),
        advance_income_tax_percentage: roundMoney(editLineAitPercentage, 3).toFixed(3),
      });
      showToast('Line item updated successfully.', 'success');
      setEditingLineId(null);
      await reload();
    } catch (err) {
      handleFormError(err, null, 'Failed to update line item.');
    } finally {
      setLineSubmitting(false);
    }
  };

  const handleCreateLineItem = async (payload, formArg) => {
    setLineSubmitting(true);
    try {
      await supplierQuotationApi.createLineItem({
        ...payload,
        supplier_quotation_id: sqId,
      });
      showToast('Line item added successfully.', 'success');
      addLineItemModal.hide();
      queryClient.invalidateQueries({
        queryKey: [
          'supplier-quotation',
          'available-rfq-lines',
          effectiveCompanyId,
          rfqId,
          sqId,
        ],
      });
      await reload();
    } catch (err) {
      handleFormError(err, formArg, 'Failed to add line item.');
    } finally {
      setLineSubmitting(false);
    }
  };

  const handleDeleteLineConfirm = async () => {
    if (!lineItemToDeleteId) return;
    setLineSubmitting(true);
    try {
      await supplierQuotationApi.deleteLineItem(lineItemToDeleteId);
      deleteLineItemModal.hide();
      setLineItemToDeleteId(null);
      showToast('Line item deleted successfully.', 'success');
      queryClient.invalidateQueries({
        queryKey: [
          'supplier-quotation',
          'available-rfq-lines',
          effectiveCompanyId,
          rfqId,
          sqId,
        ],
      });
      await reload();
    } catch (err) {
      handleFormError(err, null, 'Failed to delete line item.');
    } finally {
      setLineSubmitting(false);
    }
  };

  const items = record?.line_items || [];
  const { columns, actions: tableActions } =
    useSupplierQuotationDetailTableConfig({
      editingLineId,
      editLineUnitPrice,
      setEditLineUnitPrice,
      editLineNotes,
      setEditLineNotes,
      editLineDiscountAmount,
      setEditLineDiscountAmount,
      editLineVatPercentage,
      setEditLineVatPercentage,
      editLineAitPercentage,
      setEditLineAitPercentage,
      submitting: lineSubmitting,
      canEdit,
      canDelete,
      can: lineItemCan,
      handleSaveLine,
      handleCancelEditLine,
      handleStartEditLine,
      handleDeleteLine,
      setHistoryLineItemId,
      lineItemHistoryModal,
    });

  const subtotalVal = roundMoney(record?.subtotal || 0, 2);
  const discountVal = roundMoney(record?.discount_amount || 0, 2);
  const vatVal = roundMoney(record?.value_added_tax_amount || 0, 2);
  const aitVal = roundMoney(record?.advance_income_tax_amount || 0, 2);
  const grandTotalVal = roundMoney(record?.grand_total || 0, 2);

  return (
    <>
      <CrudDocumentLinesSection
        mode="modal"
        title="Line Items"
        titleIcon="solar:list-arrow-down-broken"
        lines={items}
        columns={columns}
        actions={tableActions}
        showSerial={false}
        canAdd={false}
        canEdit={false}
        canDelete={false}
        emptyText="No line items found for this supplier quotation."
        guideId="supplier-quotation/detail.lines"
        headerActions={
          <div className="d-flex gap-2">
            {lineItemCan.create && isEditableStatus && (
              <AppButton
                variant="primary"
                size="sm"
                icon="solar:plus-circle-broken"
                onClick={addLineItemModal.show}
              >
                Add Line Item
              </AppButton>
            )}
            <ModelHistoryButton
              show={lineItemCan.auditViewModel}
              size="sm"
              className="d-inline-flex align-items-center text-nowrap"
              onClick={lineItemModelHistoryModal.show}
            />
          </div>
        }
        footerCells={
          items.length > 0
            ? [
                {
                  content: <span className="fw-bold text-dark">Total</span>,
                  colSpan: 5,
                  align: 'end',
                  className: 'pe-3',
                },
                {
                  content: (
                    <span className="fw-bold text-dark font-monospace">
                      {formatAmount(subtotalVal)}
                    </span>
                  ),
                  align: 'end',
                },
                { content: '', align: 'end' },
                {
                  content: (
                    <span className="fw-semibold text-muted font-monospace">
                      {formatAmount(vatVal)}
                    </span>
                  ),
                  align: 'end',
                },
                { content: '', align: 'end' },
                {
                  content: (
                    <span className="fw-semibold text-muted font-monospace">
                      {formatAmount(aitVal)}
                    </span>
                  ),
                  align: 'end',
                },
                {
                  content: (
                    <span className="fw-semibold text-muted font-monospace">
                      {formatAmount(discountVal)}
                    </span>
                  ),
                  align: 'end',
                },
                {
                  content: (
                    <span className="fw-bold text-primary font-monospace">
                      {formatAmount(grandTotalVal)}
                    </span>
                  ),
                  align: 'end',
                },
                { content: '', colSpan: 2 },
              ]
            : null
        }
        totals={
          items.length > 0
            ? {
                subtotal: subtotalVal,
                discountTotal: discountVal,
                netTotal: subMoney(subtotalVal, discountVal, 2),
                taxTotal: vatVal,
                aitTotal: aitVal,
                grandTotal: grandTotalVal,
              }
            : null
        }
        totalsProps={{
          decimals: 2,
          deductAit: true,
          subtotalLabel: 'Subtotal',
          discountLabel: 'Discount',
          netLabel: 'Net Subtotal',
          taxLabel: 'VAT',
          aitLabel: 'AIT (Withheld)',
          totalLabel: 'Quotation Grand Total',
        }}
      />

      <ActionConfirmModal
        show={deleteLineItemModal.open}
        onHide={() => {
          deleteLineItemModal.hide();
          setLineItemToDeleteId(null);
        }}
        onConfirm={handleDeleteLineConfirm}
        actionName="Delete Line Item"
        variant="danger"
        icon="solar:trash-bin-minimalistic-broken"
        message="Are you sure you want to delete this line item? This action cannot be undone."
        submitting={lineSubmitting}
      />

      <AddSupplierQuotationLineItemModal
        show={addLineItemModal.open}
        onHide={addLineItemModal.hide}
        availableRfqLineItems={availableRfqLineItems}
        onSubmit={handleCreateLineItem}
        submitting={lineSubmitting}
      />
    </>
  );
}
