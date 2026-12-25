'use client';

import { useCallback } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AppButton,
  CrudDetailsPage,
  FEATURE_KEYS,
  IconifyIcon,
  SmartTableSection,
  formatCurrency,
  guideAnchor,
  useFeaturePermissions,
  useModal,
} from '@/core';
import CreateRfqModal from '@/app/(admin)/procurement-management/request-for-quotation/components/CreateRfqModal';
import { RAISED_REQUISITION_CONFIG } from '../config/module.config';
import { RAISED_REQUISITION_DETAIL_CONFIG } from '../config/detail.config';
import { RAISED_REQUISITION_EDIT_FORM_CONFIG } from '../config/form.config';
import { useRaisedRequisitionLineItemsTableConfig } from '../hooks/useRaisedRequisitionLineItemsTableConfig';
import { raisedRequisitionApi } from '../utils/raisedRequisitionApi';

export default function RaisedRequisitionDetailsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const companyId = searchParams.get('company_id') || '';
  const fromPage = searchParams.get('from');

  const { can: rfqCan } = useFeaturePermissions(FEATURE_KEYS.REQUEST_FOR_QUOTATION, [
    'create',
  ]);
  const { can: poCan } = useFeaturePermissions('purchase-order', ['create']);

  const raiseRfqModal = useModal();

  const { columns: lineItemColumns } = useRaisedRequisitionLineItemsTableConfig();

  const handleDeleteSuccess = useCallback(() => {
    if (fromPage === 'approved-requisitions') {
      router.push(
        `/requisition-management/approved-requisitions${
          companyId ? `?company_id=${companyId}` : ''
        }`
      );
    } else {
      router.push(
        `/procurement-management/raised-requisitions-for-purchase${
          companyId ? `?company_id=${companyId}` : ''
        }`
      );
    }
  }, [fromPage, router, companyId]);

  return (
    <CrudDetailsPage
      config={RAISED_REQUISITION_CONFIG}
      detailsConfig={RAISED_REQUISITION_DETAIL_CONFIG}
      api={raisedRequisitionApi}
      title={(record) => (
        <span className="font-monospace">
          {record?.raise_no || 'Raised Requisition'}
        </span>
      )}
      subtitle={(record) =>
        record?.requisition_info?.project_name
          ? `Project: ${record.requisition_info.project_name}`
          : ''
      }
      formConfig={RAISED_REQUISITION_EDIT_FORM_CONFIG}
      onDeleteSuccess={handleDeleteSuccess}
      headerExtra={({ record }) => (
        <>
          {Boolean(rfqCan?.create) &&
            record?.can_raise_for_rfq &&
            record?.status === 'PENDING' && (
              <AppButton
                variant="primary"
                size="sm"
                className="d-inline-flex align-items-center text-nowrap gap-1"
                onClick={raiseRfqModal.show}
              >
                <IconifyIcon icon="solar:document-add-broken" className="fs-16" />
                <span>Raise RFQ</span>
              </AppButton>
            )}
          {Boolean(poCan?.create) && record?.can_create_po !== false && (
            <AppButton
              variant="success"
              size="sm"
              icon="solar:document-add-broken"
              onClick={() => {
                const reqLabel =
                  record?.requisition_no_display || record?.requisition_no || '';
                router.push(
                  `/procurement-management/purchase-order?company_id=${companyId}&create=true&mode=from_raised_po&source_id=${record?.id}&source_label=${encodeURIComponent(reqLabel)}`
                );
              }}
            >
              <span>Create Purchase Order</span>
            </AppButton>
          )}
        </>
      )}
      afterSections={({ record }) => {
        const items = record?.line_items || [];
        const grandTotal = items.reduce((acc, item) => {
          const qty = item.requisition_quantity ?? item.quantity ?? 0;
          const rate = item.unit_price ?? item.estimated_rate ?? item.rate ?? 0;
          const lineTotal =
            item.line_total ?? item.total_amount ?? item.amount ?? qty * rate;
          return acc + Number(lineTotal || 0);
        }, 0);

        const footerCells =
          items.length > 0
            ? [
                {
                  colSpan: 5,
                  content: 'Grand Total',
                  align: 'end',
                  className: 'fw-semibold',
                },
                {
                  content: formatCurrency(grandTotal),
                  align: 'end',
                  className: 'text-dark font-monospace fw-semibold',
                },
                {
                  colSpan: 3,
                  content: '',
                },
              ]
            : null;

        return (
          <Row
            className="gy-3 mb-3"
            {...guideAnchor('raised-requisitions-for-purchase/detail.lines')}
          >
            <Col xs={12}>
              <SmartTableSection
                data={items}
                columns={lineItemColumns}
                actions={[]}
                company={
                  record?.company || record?.company_id || companyId || 'details'
                }
                label="Raised Line Items"
                titleIcon="solar:checklist-minimalistic-broken"
                showSerial
                bordered
                footerCells={footerCells}
                emptyText="No line items raised for this purchase requisition."
              />
            </Col>
          </Row>
        );
      }}
      extraModals={({ record, reload, id }) => (
        <CreateRfqModal
          show={raiseRfqModal.open}
          onHide={raiseRfqModal.hide}
          company={companyId}
          prefilledRequisitionId={record?.id}
          onSuccess={(newRfq) => {
            if (newRfq?.id) {
              router.push(
                `/procurement-management/request-for-quotation/${newRfq.id}?company_id=${companyId}&from=raised&source_id=${id}`
              );
            } else {
              reload();
            }
          }}
        />
      )}
    />
  );
}
