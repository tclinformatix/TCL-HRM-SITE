'use client';

import React, { useCallback, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Alert, Card, CardBody, Table } from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  StatusBadge,
  showToast,
} from '@/core';
import { ReasonModal } from '@/components/sales/DocumentParts';
import { RETURN_STATUSES, labelOf, money } from '@/components/sales/salesHelpers';
import { salesReturnCrudApi } from '../../_shared/salesO2cApi';
import { SALES_RETURNS_CONFIG } from '../config/module.config';
import {
  RETURN_REASONS,
  SALES_RETURNS_DETAIL_CONFIG,
} from '../config/detail.config';

export default function SalesReturnDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const company = searchParams.get('company') || '';

  const [confirm, setConfirm] = useState(null);
  const [reason, setReason] = useState(null);
  const [busy, setBusy] = useState(false);

  const goTo = useCallback(
    (path, docCompany) => {
      const targetCompany = company || docCompany || '';
      router.push(targetCompany ? `${path}?company=${targetCompany}` : path);
    },
    [company, router]
  );

  const runConfirm = async (doc, reload) => {
    setBusy(true);
    try {
      if (confirm === 'delete') {
        await salesReturnCrudApi.delete(id);
        showToast('Return deleted', 'success');
        return goTo('/sales-management/sales-returns', doc?.company);
      }
      const res = await salesReturnCrudApi.postAction(id, 'receive');
      showToast(res?.message || 'Received', 'success');
      setConfirm(null);
      await reload?.();
    } catch (err) {
      showToast(err?.message || 'Action failed', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <CrudDetailsPage
      config={SALES_RETURNS_CONFIG}
      api={salesReturnCrudApi}
      detailsConfig={SALES_RETURNS_DETAIL_CONFIG}
      recordId={id}
      title={(doc) => (
        <span className="font-monospace">
          {doc?.return_no || 'Sales Return'}
        </span>
      )}
      subtitle={(doc) =>
        doc
          ? `${doc.customer_name} · from ${doc.delivery_no}`
          : 'Sales Management'
      }
      status={(doc) => doc?.status}
      status_display={(doc) => labelOf(RETURN_STATUSES, doc?.status)}
      beforeSections={({ record: doc }) => {
        const note = doc?.credit_note;
        if (!note || note.status !== 'DRAFT') return null;
        return (
          <Alert variant="warning" className="fs-13 mb-3">
            Credit note {note.note_no} is a draft. Review it and submit it for
            approval so the customer is credited.
          </Alert>
        );
      }}
      headerExtra={({ record: doc, can }) => {
        if (!doc) return null;
        const status = doc.status;
        const note = doc.credit_note;
        const btn = (key, label, variant, icon, onClick) => (
          <AppButton
            key={key}
            variant={`soft-${variant}`}
            size="sm"
            icon={icon}
            onClick={onClick}
          >
            <span>{label}</span>
          </AppButton>
        );

        return (
          <div className="d-flex flex-wrap align-items-center gap-2">
            {status === 'DRAFT' &&
              can?.delete &&
              btn(
                'delete',
                'Delete',
                'danger',
                'solar:trash-bin-trash-broken',
                () => setConfirm('delete')
              )}
            {status === 'DRAFT' &&
              can?.cancel &&
              btn('cancel', 'Cancel', 'danger', 'solar:close-circle-broken', () =>
                setReason('cancel')
              )}
            {status === 'RECEIVED' &&
              can?.reverse &&
              btn(
                'reverse',
                'Reverse',
                'danger',
                'solar:undo-left-round-broken',
                () => setReason('reverse')
              )}
            {note &&
              btn(
                'note',
                'Open Credit Note',
                'primary',
                'solar:card-recive-broken',
                () =>
                  goTo(`/sales-management/credit-notes/${note.id}`, doc.company)
              )}
            {status === 'DRAFT' &&
              can?.approve &&
              btn('receive', 'Receive Goods', 'success', 'solar:box-broken', () =>
                setConfirm('receive')
              )}
          </div>
        );
      }}
      afterSections={({ record: doc }) => {
        if (!doc) return null;
        return (
          <Card
            className="border-0 shadow-sm mb-3"
            data-guide="sales-returns/detail.lines"
          >
            <CardBody className="p-3">
              <Table bordered size="sm" className="fs-13 align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Item</th>
                    <th className="text-end">Delivered</th>
                    <th className="text-end">Returned</th>
                    <th>Condition</th>
                    <th>Batch</th>
                    <th className="text-end">Unit Cost</th>
                    <th className="text-end">Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {(doc.lines || []).map((l) => (
                    <tr key={l.id}>
                      <td>{l.line_no}</td>
                      <td>
                        <div className="fw-semibold">{l.item_name}</div>
                        <div className="text-muted fs-11">{l.item_sku}</div>
                      </td>
                      <td className="text-end font-monospace">
                        {Number(l.delivered_quantity)}
                      </td>
                      <td className="text-end font-monospace">
                        {Number(l.quantity)} {l.uom_symbol}
                      </td>
                      <td>
                        <StatusBadge
                          value={
                            l.condition === 'GOOD' ? 'available' : 'quarantine'
                          }
                          status_display={
                            l.condition === 'GOOD' ? 'Good' : 'Damaged'
                          }
                        />
                      </td>
                      <td>{l.batch_number || '—'}</td>
                      <td className="text-end font-monospace">
                        {money(l.unit_cost)}
                      </td>
                      <td className="text-end font-monospace fw-semibold">
                        {money(l.total_cost)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </CardBody>
          </Card>
        );
      }}
      extraModals={({ record: doc, reload }) => (
        <>
          <ReasonModal
            show={Boolean(reason)}
            onHide={() => setReason(null)}
            title={reason ? RETURN_REASONS[reason].title : ''}
            submitLabel={reason ? RETURN_REASONS[reason].label : ''}
            variant="danger"
            message={reason ? RETURN_REASONS[reason].message : ''}
            reasonRequired={reason ? RETURN_REASONS[reason].required : true}
            onSubmit={async ({ reason: text }) => {
              try {
                const res = await salesReturnCrudApi.postAction(id, reason, {
                  reason: text,
                });
                showToast(res?.message || 'Done', 'success');
                setReason(null);
                await reload?.();
              } catch (err) {
                showToast(err?.message || 'Action failed', 'danger');
              }
            }}
          />
          <ActionConfirmModal
            show={Boolean(confirm)}
            onHide={() => !busy && setConfirm(null)}
            onConfirm={() => runConfirm(doc, reload)}
            actionName={confirm === 'delete' ? 'Delete' : 'Receive Goods'}
            variant={confirm === 'delete' ? 'danger' : 'success'}
            icon={
              confirm === 'delete'
                ? 'solar:trash-bin-trash-broken'
                : 'solar:box-broken'
            }
            itemName={doc?.return_no}
            submitting={busy}
            message={
              confirm === 'delete'
                ? 'Delete this draft return?'
                : `Put the goods back into ${doc?.warehouse_name || ''} at the cost they left at and send the cost-of-sales reversal to Finance?${doc?.invoice_no ? ' A draft credit note is raised for the billed goods.' : ''}`
            }
          />
        </>
      )}
    />
  );
}
