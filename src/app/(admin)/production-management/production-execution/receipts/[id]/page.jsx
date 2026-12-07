'use client';

import React, { useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Badge, Card, CardBody, Col, Row, Table } from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  DetailsCard,
  showToast,
  useModal,
} from '@/core';
import { ReasonModal } from '@/components/sales/DocumentParts';
import ReceiptModal from '@/components/production/ReceiptModal';
import {
  productionOrderApi,
  productionReceiptApi,
} from '@/components/production/productionApi';
import {
  OUTPUT_ROLES,
  QC_STATES,
  RECEIPT_STATUSES,
  labelOf,
  money,
} from '@/components/production/productionHelpers';
import { PRODUCTION_EXECUTION_CONFIG } from '../../config/module.config';
import {
  PRODUCTION_RECEIPT_DETAIL_CONFIG,
  RECEIPT_STEPS,
} from '../../config/detail.config';

const qty = (v) => Number(v || 0).toFixed(3);

export default function ProductionReceiptPage() {
  const { id } = useParams();
  const router = useRouter();
  const company = useSearchParams().get('company') || '';

  const [step, setStep] = useState(null);
  const [reasonFor, setReasonFor] = useState(null);
  const [busy, setBusy] = useState(false);
  const editModal = useModal();

  const { data: orderRes } = useQuery({
    queryKey: ['prod-receipt-order', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const receipt = (await productionReceiptApi.detail(id))?.data;
      if (!receipt?.order) return null;
      return (await productionOrderApi.detail(receipt.order))?.data || null;
    },
  });

  const orderPath = (doc) =>
    `/production-management/production-orders/${doc.order}?company=${company || doc.company || ''}`;

  const runStep = async (doc, reload) => {
    setBusy(true);
    try {
      if (step === 'delete') {
        await productionReceiptApi.delete(id);
        showToast('Receipt deleted', 'success');
        router.push(orderPath(doc));
        return;
      }
      const res =
        step === 'submit'
          ? await productionReceiptApi.submitApproval(id)
          : await productionReceiptApi.postAction(id, 'qc-release');
      showToast(res?.message || 'Done', 'success');
      setStep(null);
      await reload?.();
    } catch (err) {
      showToast(err?.message || 'Action failed', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const withReason = async ({ reason }, reload) => {
    try {
      const res = await productionReceiptApi.postAction(
        id,
        reasonFor === 'reject' ? 'qc-reject' : 'cancel',
        { reason }
      );
      showToast(res?.message || 'Done', 'success');
      setReasonFor(null);
      await reload?.();
    } catch (err) {
      showToast(err?.message || 'Action failed', 'danger');
    }
  };

  return (
    <CrudDetailsPage
      config={PRODUCTION_EXECUTION_CONFIG}
      api={productionReceiptApi}
      detailsConfig={PRODUCTION_RECEIPT_DETAIL_CONFIG}
      recordId={id}
      title={(doc) => (
        <span className="font-monospace">
          {doc?.receipt_no || 'Production Receipt'}
        </span>
      )}
      subtitle={(doc) =>
        doc ? `Output of ${doc.order_no} · ${doc.order_item}` : 'Production Management'
      }
      status={(doc) => doc?.status}
      status_display={(doc) => labelOf(RECEIPT_STATUSES, doc?.status)}
      headerExtra={({ record: doc, can }) => {
        if (!doc) return null;
        const awaitingQc =
          doc.status === 'POSTED' &&
          (doc.lines || []).some((l) => l.qc_state === 'PENDING');
        const buttons = [
          doc.status === 'DRAFT' && can?.delete && 'delete',
          awaitingQc && can?.qc && 'release',
          doc.is_editable && can?.submit && 'submit',
        ].filter(Boolean);
        const cancellable =
          ['DRAFT', 'REJECTED', 'POSTED'].includes(doc.status) && can?.cancel;

        return (
          <div className="d-flex flex-wrap align-items-center gap-2">
            {cancellable && (
              <AppButton
                variant="soft-danger"
                size="sm"
                icon="solar:close-circle-broken"
                onClick={() => setReasonFor('cancel')}
              >
                <span>Cancel Receipt</span>
              </AppButton>
            )}
            {awaitingQc && can?.qc && (
              <AppButton
                variant="soft-danger"
                size="sm"
                icon="solar:shield-cross-broken"
                onClick={() => setReasonFor('reject')}
              >
                <span>QC Reject</span>
              </AppButton>
            )}
            {doc.is_editable && can?.update && orderRes && (
              <AppButton
                variant="soft-warning"
                size="sm"
                icon="solar:pen-2-broken"
                onClick={editModal.show}
              >
                <span>Edit</span>
              </AppButton>
            )}
            {buttons.map((key) => (
              <AppButton
                key={key}
                variant={`soft-${RECEIPT_STEPS[key].variant}`}
                size="sm"
                icon={RECEIPT_STEPS[key].icon}
                onClick={() => setStep(key)}
              >
                <span>{RECEIPT_STEPS[key].label}</span>
              </AppButton>
            ))}
          </div>
        );
      }}
      afterSections={({ record: doc, reload }) => {
        if (!doc) return null;
        const posted = doc.status === 'POSTED' || doc.status === 'CANCELLED';
        const backflush = doc.backflush_issues || [];
        const lines = doc.lines || [];

        return (
          <>
            <Row className="gy-3">
              <Col lg={5}>
                <DetailsCard title="Backflushed Components" className="h-100">
                  <Col xs={12}>
                    {backflush.length ? (
                      <Table size="sm" className="fs-13 mb-0">
                        <tbody>
                          {backflush.map((i) => (
                            <tr key={i.id}>
                              <td className="font-monospace">{i.issue_no}</td>
                              <td className="text-end font-monospace">
                                {money(i.total_value)}
                              </td>
                              <td className="text-end">{i.status}</td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    ) : (
                      <div className="text-muted fs-13">
                        {doc.status === 'POSTED'
                          ? 'Nothing was backflushed.'
                          : 'Backflush components are issued when the receipt is approved.'}
                      </div>
                    )}
                  </Col>
                </DetailsCard>
              </Col>
              <Col xs={12}>
                <Card className="border-0 shadow-sm">
                  <CardBody className="p-3">
                    <h6 className="fw-bold mb-2">Output ({lines.length})</h6>
                    <div className="table-responsive">
                      <Table
                        bordered
                        hover
                        size="sm"
                        className="align-middle fs-13 mb-0"
                      >
                        <thead className="table-light">
                          <tr>
                            <th>Item</th>
                            <th>Role</th>
                            <th className="text-end">Quantity</th>
                            <th className="text-end">Standard / unit</th>
                            <th className="text-end">Value</th>
                            <th>Batch</th>
                            <th className="text-center">QC</th>
                          </tr>
                        </thead>
                        <tbody>
                          {lines.map((l) => (
                            <tr key={l.id}>
                              <td>
                                <span className="fw-semibold">
                                  {l.item_name}
                                </span>{' '}
                                <span className="text-muted fs-11">
                                  {l.item_sku}
                                </span>
                              </td>
                              <td>{labelOf(OUTPUT_ROLES, l.role)}</td>
                              <td className="text-end font-monospace">
                                {qty(l.quantity)} {l.uom_symbol}
                              </td>
                              <td className="text-end font-monospace">
                                {posted ? money(l.unit_value) : '—'}
                              </td>
                              <td className="text-end font-monospace">
                                {money(l.total_value)}
                              </td>
                              <td>
                                {l.batch_number || '—'}
                                {l.serial_numbers?.length > 0 && (
                                  <div className="text-muted fs-11">
                                    {l.serial_numbers.join(', ')}
                                  </div>
                                )}
                              </td>
                              <td className="text-center">
                                {posted ? (
                                  <Badge
                                    bg={`soft-${QC_STATES[l.qc_state]?.variant}`}
                                    className={`text-${QC_STATES[l.qc_state]?.variant}`}
                                  >
                                    {QC_STATES[l.qc_state]?.label}
                                  </Badge>
                                ) : (
                                  <span className="text-muted fs-12">
                                    {doc.qc_required ? 'On approval' : '—'}
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </div>
                  </CardBody>
                </Card>
              </Col>
            </Row>

            {orderRes && (
              <ReceiptModal
                show={editModal.open}
                onHide={editModal.hide}
                order={orderRes}
                receiptId={doc.id}
                onSaved={() => {
                  editModal.hide();
                  reload?.();
                }}
              />
            )}
            <ActionConfirmModal
              show={Boolean(step)}
              onHide={() => setStep(null)}
              onConfirm={() => runStep(doc, reload)}
              actionName={step ? RECEIPT_STEPS[step].label : ''}
              variant={step ? RECEIPT_STEPS[step].variant : 'primary'}
              icon={step ? RECEIPT_STEPS[step].icon : undefined}
              message={step ? RECEIPT_STEPS[step].message : ''}
              itemName={doc.receipt_no}
              submitting={busy}
            />
            <ReasonModal
              show={Boolean(reasonFor)}
              onHide={() => setReasonFor(null)}
              onSubmit={(vals) => withReason(vals, reload)}
              title={
                reasonFor === 'reject' ? 'QC Reject' : 'Cancel Receipt'
              }
              message={
                reasonFor === 'reject'
                  ? 'Everything awaiting QC leaves quarantine and is written off to the scrap loss account.'
                  : 'A posted receipt is reversed: the output leaves stock, its voucher and its backflush issues are reversed. Not possible once the output has been used.'
              }
              submitLabel={reasonFor === 'reject' ? 'Reject' : 'Cancel It'}
              variant="danger"
            />
          </>
        );
      }}
    />
  );
}
