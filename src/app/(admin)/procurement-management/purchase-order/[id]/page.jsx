'use client';

import React, { useCallback, useMemo } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Row } from 'react-bootstrap';
import {
  AppButton,
  CrudDetailsPage,
  FEATURE_KEYS,
  PERMISSIONS,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import StatusHistoryModal from '@/components/modals/StatusHistoryModal';
import { saveBlob } from '@/utils/downloadBlob';
import openPdfPreview from '@/utils/openPdfPreview';
import { CreateRfqModal } from '@/app/(admin)/procurement-management/request-for-quotation/components/CreateRfqModal';
import { PURCHASE_ORDER_CONFIG } from '../config/module.config';
import {
  PURCHASE_ORDER_DETAIL_CONFIG,
  buildPoSections,
} from '../config/detail.config';
import {
  PO_PDF_EXPORT_PATH,
  purchaseOrderApi,
} from '../utils/purchaseOrderApi';
import EditPurchaseOrderModal from '../modals/EditPurchaseOrderModal';
import AssignSupplierModal from '../modals/AssignSupplierModal';
import PurchaseOrderTermsModal from '../components/PurchaseOrderTermsModal';
import PurchaseOrderLineItemsSection from '../components/PurchaseOrderLineItemsSection';
import PurchaseOrderFinancialSummary from '../components/PurchaseOrderFinancialSummary';

export default function PurchaseOrderDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlCompanyId = searchParams.get('company_id') || '';

  const raiseRfqModal = useModal();
  const assignSupplierModal = useModal();
  const statusHistoryModal = useModal();
  const termsModal = useModal();

  const { can: rfqCan } = useFeaturePermissions(
    FEATURE_KEYS.REQUEST_FOR_QUOTATION,
    [PERMISSIONS.CREATE]
  );

  const { can: lineItemCan } = useFeaturePermissions(
    FEATURE_KEYS.PURCHASE_ORDER_LINE_ITEMS,
    [
      PERMISSIONS.VIEW,
      PERMISSIONS.CREATE,
      PERMISSIONS.UPDATE,
      PERMISSIONS.DELETE,
      PERMISSIONS.AUDIT_VIEW,
      PERMISSIONS.AUDIT_VIEW_MODEL,
    ]
  );

  const detailsConfig = useMemo(
    () => ({
      ...PURCHASE_ORDER_DETAIL_CONFIG,
      sections: buildPoSections({
        companyId: urlCompanyId,
        onOpenTermsModal: termsModal.show,
      }),
    }),
    [urlCompanyId, termsModal.show]
  );

  const customHandlers = useMemo(
    () => ({
      export: async ({ record }) => {
        try {
          openPdfPreview({
            path: PO_PDF_EXPORT_PATH,
            query: `purchase_order_id=${record?.id || id}`,
          });
        } catch (err) {
          showToast(
            err?.message || 'Failed to export Purchase Order PDF.',
            'danger'
          );
        }
      },
      excel_export: async ({ record }) => {
        try {
          const blob = await purchaseOrderApi.exportExcel(record?.id || id);
          saveBlob(
            blob,
            `Purchase-Order-${record?.po_no || record?.id || id}.xlsx`
          );
          showToast('Excel report downloaded.', 'success');
        } catch (err) {
          showToast(
            err?.message || 'Failed to export Purchase Order Excel.',
            'danger'
          );
        }
      },
    }),
    [id]
  );

  const handleRaiseRfqSuccess = useCallback(
    (newRfq, companyId, reload) => {
      if (newRfq?.id) {
        const companyQuery = companyId ? `?company_id=${companyId}&` : '?';
        router.push(
          `/procurement-management/request-for-quotation/${newRfq.id}${companyQuery}from=po&source_id=${id}`
        );
      } else {
        reload?.();
      }
    },
    [router, id]
  );

  return (
    <CrudDetailsPage
      config={PURCHASE_ORDER_CONFIG}
      api={purchaseOrderApi}
      detailsConfig={detailsConfig}
      title={(rec) => rec?.po_no || 'Purchase Order'}
      subtitle={(rec) =>
        rec?.supplier_name
          ? `${rec.supplier_name} · Procurement Management`
          : 'Procurement Management'
      }
      EditModal={EditPurchaseOrderModal}
      customHandlers={customHandlers}
      headerExtra={({ record, can }) => {
        const statusUpper = String(record?.status || '').toUpperCase();
        const needsSupplier =
          record?.settlement_mode !== 'EMPLOYEE' &&
          !record?.supplier &&
          statusUpper === 'PENDING_APPROVAL' &&
          can?.update;

        return (
          <div className="d-flex flex-wrap align-items-center gap-2">
            {rfqCan?.create && record?.can_raise_for_rfq && (
              <AppButton
                variant="primary"
                size="sm"
                onClick={raiseRfqModal.show}
                icon="solar:document-add-broken"
              >
                <span>Raise RFQ</span>
              </AppButton>
            )}

            {needsSupplier && (
              <AppButton
                variant="warning"
                size="sm"
                onClick={assignSupplierModal.show}
                icon="solar:user-plus-broken"
              >
                <span>Assign Supplier</span>
              </AppButton>
            )}

            {record?.id && (
              <AppButton
                variant="soft-secondary"
                size="sm"
                onClick={statusHistoryModal.show}
                icon="solar:clock-circle-broken"
                title="View status transitions"
              >
                <span>Status Log</span>
              </AppButton>
            )}
          </div>
        );
      }}
      afterSections={({ record, reload }) => {
        if (!record) return null;
        const effectiveCompanyId =
          urlCompanyId || record?.company || record?.company_id || '';
        const items = record?.line_items || [];
        const hasAdjustments =
          Array.isArray(record?.adjustments) && record.adjustments.length > 0;

        return (
          <>
            {lineItemCan?.view && (
              <Row className="g-3 mb-3">
                <PurchaseOrderLineItemsSection
                  id={record?.id || id}
                  companyId={effectiveCompanyId}
                  record={record}
                  items={items}
                  creationMode={record?.po_creation_type || 'direct'}
                  lineItemCan={lineItemCan}
                  fetchDetails={reload}
                />
              </Row>
            )}

            {(items.length > 0 || hasAdjustments) && (
              <div className="mb-3">
                <PurchaseOrderFinancialSummary record={record} />
              </div>
            )}
          </>
        );
      }}
      extraModals={({ record, reload }) => {
        const effectiveCompanyId =
          urlCompanyId || record?.company || record?.company_id || '';

        return (
          <>
            <CreateRfqModal
              show={raiseRfqModal.open}
              onHide={raiseRfqModal.hide}
              company={effectiveCompanyId}
              prefilledPoId={record?.id || id}
              onSuccess={(newRfq) =>
                handleRaiseRfqSuccess(newRfq, effectiveCompanyId, reload)
              }
            />

            <AssignSupplierModal
              show={assignSupplierModal.open}
              onHide={assignSupplierModal.hide}
              record={record}
              onSuccess={reload}
            />

            <StatusHistoryModal
              show={statusHistoryModal.open}
              onHide={statusHistoryModal.hide}
              title="Purchase Order Status History"
              documentId={record?.id || id}
              documentNo={record?.po_no}
              documentLabel="PO Number"
              documentNoField="po_no"
              fetchHistory={purchaseOrderApi.getStatusHistory}
            />

            <PurchaseOrderTermsModal
              show={termsModal.open}
              onHide={termsModal.hide}
              record={record}
            />
          </>
        );
      }}
    />
  );
}
