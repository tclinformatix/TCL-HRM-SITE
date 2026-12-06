'use client';

import { useCallback, useMemo } from 'react';
import { Badge, Col, Row } from 'react-bootstrap';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AppButton,
  CrudDetailsPage,
  FEATURE_KEYS,
  IconifyIcon,
  StatusBadge,
  formatCurrency,
  guideAnchor,
  useFeaturePermissions,
  useModal,
} from '@/core';
import SmartTableSection from '@/components/table/SmartTableSection';
import CreateRfqModal from '@/app/(admin)/procurement-management/request-for-quotation/components/CreateRfqModal';
import { RAISED_REQUISITION_CONFIG } from '../config/module.config';
import { RAISED_REQUISITION_DETAIL_CONFIG } from '../config/detail.config';
import { raisedRequisitionApi } from '../utils/raisedRequisitionApi';
import RaisedRequisitionEditModal from '../modals/RaisedRequisitionEditModal';

const getOrderStatusVariant = (statusValue) => {
  if (!statusValue) return 'secondary';
  if (statusValue.includes('PARTIAL')) return 'info';
  if (
    statusValue.includes('FULLY') ||
    (statusValue.includes('ORDERED') && statusValue !== 'NOT_ORDERED')
  ) {
    return 'success';
  }
  return 'secondary';
};

const getReceiveStatusVariant = (statusValue) => {
  if (!statusValue) return 'secondary';
  if (statusValue.includes('PARTIAL')) return 'info';
  if (
    statusValue.includes('FULLY') ||
    (statusValue.includes('RECEIVED') && statusValue !== 'NOT_RECEIVED')
  ) {
    return 'success';
  }
  return 'secondary';
};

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

  const lineItemColumns = useMemo(
    () => [
      {
        key: 'item_name',
        label: 'Item Name',
        whiteSpace: 'normal',
        render: (_, item) => {
          const itemName =
            item.item_name ||
            item.requisition_item_name ||
            item.item_info?.item_name ||
            '—';
          return (
            <div className="fw-medium text-dark">
              <div>{itemName}</div>
              <div className="d-flex flex-wrap gap-1 align-items-center mt-1">
                {item.item_type_display && (
                  <Badge
                    bg="light"
                    text="dark"
                    className="border fw-normal"
                    style={{ fontSize: '9px', padding: '2px 4px' }}
                  >
                    {item.item_type_display}
                  </Badge>
                )}
                {item.specification && (
                  <span
                    className="text-muted small fw-normal ms-1"
                    style={{ fontSize: '10px' }}
                    title="Specification"
                  >
                    • Spec: {item.specification}
                  </span>
                )}
              </div>
            </div>
          );
        },
      },
      {
        key: 'item_sku',
        label: 'SKU / Code',
        copyable: true,
        render: (_, item) => (
          <span className="font-monospace text-muted">
            {item.item_sku ||
              item.requisition_item_sku ||
              item.item_info?.item_sku ||
              item.item_code ||
              '—'}
          </span>
        ),
      },
      {
        key: 'requisition_quantity',
        label: 'Req. Qty',
        align: 'end',
        width: 120,
        render: (_, item) => {
          const qty = item.requisition_quantity ?? item.quantity ?? 0;
          const unitSymbol = item.unit_symbol || item.unit_name || '';
          return (
            <span className="fw-semibold text-dark">
              {qty}{' '}
              {unitSymbol && (
                <span className="text-muted small fw-normal">
                  ({unitSymbol})
                </span>
              )}
            </span>
          );
        },
      },
      {
        key: 'unit_price',
        label: 'Est. Rate',
        align: 'end',
        width: 130,
        render: (_, item) => (
          <span className="text-muted">
            {formatCurrency(
              item.unit_price ?? item.estimated_rate ?? item.rate ?? 0
            )}
          </span>
        ),
      },
      {
        key: 'line_total',
        label: 'Total Amount',
        align: 'end',
        width: 130,
        render: (_, item) => {
          const qty = item.requisition_quantity ?? item.quantity ?? 0;
          const rate = item.unit_price ?? item.estimated_rate ?? item.rate ?? 0;
          const lineTotal =
            item.line_total ?? item.total_amount ?? item.amount ?? qty * rate;
          return (
            <span className="fw-semibold text-dark">
              {formatCurrency(lineTotal)}
            </span>
          );
        },
      },
      {
        key: 'order_status',
        label: 'Order Status',
        align: 'center',
        width: 150,
        render: (_, item) => (
          <>
            <span className="fw-semibold text-dark d-block mb-1">
              {item.ordered_quantity ?? 0}
            </span>
            <StatusBadge
              value={item.order_status}
              status_display={item.order_status_display}
              variant={getOrderStatusVariant(item.order_status)}
            />
          </>
        ),
      },
      {
        key: 'receive_status',
        label: 'Receive Status',
        align: 'center',
        width: 150,
        render: (_, item) => (
          <>
            <span className="fw-semibold text-dark d-block mb-1">
              {item.received_quantity ?? 0}
            </span>
            <StatusBadge
              value={item.receive_status}
              status_display={item.receive_status_display}
              variant={getReceiveStatusVariant(item.receive_status)}
            />
          </>
        ),
      },
      {
        key: 'remarks',
        label: 'Remarks',
        whiteSpace: 'normal',
        render: (_, item) => (
          <span
            className="text-muted text-wrap d-block"
            style={{ maxWidth: '200px' }}
          >
            {item.requisition_remarks || item.remarks || '—'}
          </span>
        ),
      },
    ],
    []
  );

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
      EditModal={RaisedRequisitionEditModal}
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
          companyId={companyId}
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
