'use client';

import React, { Fragment, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import {
  Alert,
  Badge,
  ButtonGroup,
  Card,
  CardBody,
  Col,
  Form,
  Row,
  Table,
} from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  FEATURE_KEYS,
  IconifyIcon,
  PERMISSIONS,
  guideAnchor,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import MrpRequisitionModal from '@/components/production/MrpRequisitionModal';
import { mrpApi } from '@/components/production/productionApi';
import {
  MRP_ACTIONS,
  MRP_RUN_STATUSES,
  MRP_SOURCES,
  filterMrpLines,
  labelOf,
  requisitionableLines,
} from '@/components/production/productionHelpers';
import { MRP_CONFIG } from '../config/module.config';
import { MRP_CHIPS, MRP_DETAIL_CONFIG } from '../config/detail.config';

const qty = (v) => Number(v || 0).toFixed(3);

export default function MrpRunPage() {
  const { id } = useParams();
  const company = useSearchParams().get('company') || '';

  const { can: canRequisition } = useFeaturePermissions(
    FEATURE_KEYS.REQUISITION_LIST,
    [PERMISSIONS.CREATE]
  );

  const [chip, setChip] = useState('OPEN');
  const [open, setOpen] = useState(() => new Set());
  const [picked, setPicked] = useState(() => new Set());
  const [ordering, setOrdering] = useState(null);
  const [archiving, setArchiving] = useState(false);
  const [busy, setBusy] = useState(false);
  const requisitionModal = useModal();

  const toggle = (setter, key) =>
    setter((s) => {
      const n = new Set(s);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });

  const createOrder = async (reload) => {
    setBusy(true);
    try {
      const res = await mrpApi.createOrder(id, ordering.id);
      showToast(res?.message || 'Production order created', 'success');
      setOrdering(null);
      setPicked(new Set());
      await reload?.();
    } catch (err) {
      showToast(err?.message || 'Create failed', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const archiveRun = async (reload) => {
    setBusy(true);
    try {
      const res = await mrpApi.archive(id);
      showToast(res?.message || 'Archived', 'success');
      setArchiving(false);
      await reload?.();
    } catch (err) {
      showToast(err?.message || 'Archive failed', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <CrudDetailsPage
      config={MRP_CONFIG}
      api={mrpApi}
      detailsConfig={MRP_DETAIL_CONFIG}
      recordId={id}
      title={(doc) => (
        <span className="font-monospace">{doc?.run_no || 'MRP Run'}</span>
      )}
      subtitle={(doc) =>
        doc
          ? `Run ${doc.as_of}${doc.horizon_date ? ` · horizon ${doc.horizon_date}` : ''} · ${doc.warehouse_name || 'whole company'}${doc.include_reorder_level ? ' · tops up to minimum stock' : ''}`
          : 'Production Management'
      }
      status={(doc) => doc?.status}
      status_display={(doc) => labelOf(MRP_RUN_STATUSES, doc?.status)}
      stats={(doc) => {
        if (!doc) return [];
        return [
          {
            label: 'Items Planned',
            value: doc.line_count,
            icon: 'solar:box-broken',
            variant: 'primary',
          },
          {
            label: 'To Produce',
            value: doc.produce_count,
            icon: 'solar:buildings-3-broken',
            variant: 'info',
          },
          {
            label: 'To Buy',
            value: doc.purchase_count,
            icon: 'solar:cart-large-broken',
            variant: 'warning',
          },
          {
            label: 'Acted On',
            value: (doc.lines || []).filter((l) => l.is_actioned).length,
            icon: 'solar:check-circle-broken',
            variant: 'success',
          },
        ];
      }}
      headerExtra={({ record: doc, can }) => {
        if (!doc) return null;
        const live = doc.status === 'COMPLETED';
        const purchasable = requisitionableLines(doc.lines || []);
        const pickedCount = purchasable.filter((l) => picked.has(l.id)).length;

        return (
          <div className="d-flex flex-wrap align-items-center gap-2">
            {live && can?.update && (
              <AppButton
                variant="soft-secondary"
                size="sm"
                icon="solar:archive-broken"
                onClick={() => setArchiving(true)}
              >
                <span>Archive</span>
              </AppButton>
            )}
            {live && can?.create && canRequisition?.create && (
              <AppButton
                variant="soft-primary"
                size="sm"
                icon="solar:clipboard-add-broken"
                disabled={!pickedCount}
                onClick={requisitionModal.show}
              >
                <span>
                  {pickedCount
                    ? `Create Requisition (${pickedCount})`
                    : 'Create Requisition'}
                </span>
              </AppButton>
            )}
          </div>
        );
      }}
      beforeSections={({ record: doc }) => {
        if (!doc) return null;
        const live = doc.status === 'COMPLETED';
        return (
          <>
            {!live && (
              <Alert variant="secondary" className="fs-13">
                This run is archived. Run MRP again to plan from today&apos;s
                position.
              </Alert>
            )}
            {(doc.notes || []).map((note) => (
              <div key={note} className="text-muted fs-12 mb-2">
                <IconifyIcon icon="solar:info-circle-broken" className="me-1" />
                {note}
              </div>
            ))}
          </>
        );
      }}
      afterSections={({ record: doc, can, reload }) => {
        if (!doc) return null;
        const live = doc.status === 'COMPLETED';
        const lines = filterMrpLines(doc.lines || [], chip);
        const purchasable = requisitionableLines(doc.lines || []);
        const pickedLines = purchasable.filter((l) => picked.has(l.id));
        const companyParam = company || doc.company || '';

        const docLink = (line) => {
          if (line.production_order) {
            return (
              <Link
                href={`/production-management/production-orders/${line.production_order}?company=${companyParam}`}
                className="font-monospace"
              >
                {line.production_order_no}
              </Link>
            );
          }
          if (line.requisition) {
            return (
              <Link
                href={`/requisition-management/requisition-details/${line.requisition}?company=${companyParam}`}
                className="font-monospace"
              >
                {line.requisition_no}
              </Link>
            );
          }
          return null;
        };

        return (
          <>
            <Card className="border-0 shadow-sm" {...guideAnchor('production-mrp/detail.requirements')}>
              <CardBody className="p-3">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                  <h6 className="fw-bold mb-0">Requirements</h6>
                  <ButtonGroup size="sm">
                    {MRP_CHIPS.map((c) => (
                      <AppButton
                        key={c.key || 'all'}
                        size="sm"
                        variant={chip === c.key ? 'primary' : 'outline-secondary'}
                        onClick={() => setChip(c.key)}
                      >
                        {c.label}
                      </AppButton>
                    ))}
                  </ButtonGroup>
                </div>
                <div className="table-responsive">
                  <Table
                    bordered
                    hover
                    size="sm"
                    className="align-middle fs-13 mb-0"
                  >
                    <thead className="table-light">
                      <tr>
                        <th style={{ width: 32 }} />
                        <th>Item</th>
                        <th className="text-center">Level</th>
                        <th className="text-end">Demand</th>
                        <th className="text-end">Available</th>
                        <th className="text-end">Incoming</th>
                        <th className="text-end">Short</th>
                        <th className="text-end">Suggested</th>
                        <th>Need By</th>
                        <th className="text-center">Action</th>
                        <th>Done</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lines.length === 0 && (
                        <tr>
                          <td colSpan={11} className="text-center text-muted py-3">
                            Nothing here.
                          </td>
                        </tr>
                      )}
                      {lines.map((l) => {
                        const action = MRP_ACTIONS[l.action];
                        const canPick =
                          live && l.action === 'PURCHASE' && !l.is_actioned;
                        return (
                          <Fragment key={l.id}>
                            <tr>
                              <td className="text-center">
                                {canPick ? (
                                  <Form.Check
                                    checked={picked.has(l.id)}
                                    onChange={() => toggle(setPicked, l.id)}
                                    aria-label={`Pick ${l.item_name}`}
                                  />
                                ) : (
                                  <IconifyIcon
                                    icon={
                                      open.has(l.id)
                                        ? 'solar:alt-arrow-down-linear'
                                        : 'solar:alt-arrow-right-linear'
                                    }
                                    className="cursor-pointer"
                                    onClick={() => toggle(setOpen, l.id)}
                                  />
                                )}
                              </td>
                              <td
                                className="cursor-pointer"
                                onClick={() => toggle(setOpen, l.id)}
                              >
                                <span className="fw-semibold">{l.item_name}</span>{' '}
                                <span className="text-muted fs-11">
                                  {l.item_sku}
                                </span>
                                {l.sales_order && (
                                  <div className="fs-11 text-muted">
                                    Make to order for {l.sales_order.order_no}
                                  </div>
                                )}
                                {l.bom_code && (
                                  <div className="fs-11 text-muted">
                                    BOM {l.bom_code}
                                  </div>
                                )}
                              </td>
                              <td className="text-center">{l.low_level_code}</td>
                              <td className="text-end font-monospace">
                                {qty(l.gross_demand)}
                              </td>
                              <td className="text-end font-monospace">
                                {qty(l.available)}
                              </td>
                              <td className="text-end font-monospace">
                                {qty(l.scheduled_receipts)}
                              </td>
                              <td
                                className={`text-end font-monospace ${Number(l.net_shortage) > 0 ? 'text-danger fw-semibold' : ''}`}
                              >
                                {qty(l.net_shortage)}
                              </td>
                              <td className="text-end font-monospace">
                                {Number(l.suggested_quantity)
                                  ? `${qty(l.suggested_quantity)} ${l.uom_symbol}`
                                  : '—'}
                              </td>
                              <td>
                                {l.need_by || '—'}
                                {l.order_by && l.order_by !== l.need_by && (
                                  <div className="fs-11 text-muted">
                                    order by {l.order_by} ({l.lead_time_days} d
                                    lead)
                                  </div>
                                )}
                              </td>
                              <td className="text-center">
                                <Badge
                                  bg={`soft-${action.variant}`}
                                  className={`text-${action.variant}`}
                                >
                                  {action.label}
                                </Badge>
                              </td>
                              <td>
                                {docLink(l) ||
                                  (live &&
                                    l.action === 'PRODUCE' &&
                                    can?.create && (
                                      <AppButton
                                        size="sm"
                                        variant="soft-primary"
                                        icon="solar:add-circle-broken"
                                        onClick={() => setOrdering(l)}
                                      >
                                        <span>Production Order</span>
                                      </AppButton>
                                    )) ||
                                  '—'}
                              </td>
                            </tr>
                            {open.has(l.id) && (
                              <tr className="bg-light-subtle fs-12">
                                <td />
                                <td colSpan={10}>
                                  <Row>
                                    <Col md={7}>
                                      <div className="fw-semibold mb-1">
                                        Demand
                                      </div>
                                      {(l.demand_detail || []).map((d, i) => (
                                        <div key={i}>
                                          {MRP_SOURCES[d.source] || d.source} ·{' '}
                                          {d.document}
                                          {d.date ? ` · ${d.date}` : ''} —{' '}
                                          <span className="font-monospace">
                                            {qty(d.quantity)}
                                          </span>
                                        </div>
                                      ))}
                                    </Col>
                                    <Col md={5}>
                                      <div className="fw-semibold mb-1">
                                        Incoming
                                      </div>
                                      {(l.supply_detail || []).length ? (
                                        l.supply_detail.map((s, i) => (
                                          <div key={i}>
                                            {MRP_SOURCES[s.source] || s.source} ·{' '}
                                            {s.document} —{' '}
                                            <span className="font-monospace">
                                              {qty(s.quantity)}
                                            </span>
                                          </div>
                                        ))
                                      ) : (
                                        <div className="text-muted">
                                          Nothing on its way.
                                        </div>
                                      )}
                                    </Col>
                                  </Row>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </tbody>
                  </Table>
                </div>
                <div className="text-muted fs-12 mt-2">
                  Short = demand − available − incoming. Tick purchase lines to
                  put them on one requisition; producible shortages become draft
                  production orders, and a make-to-order line becomes an order
                  for its sales line.
                </div>
              </CardBody>
            </Card>

            <ActionConfirmModal
              show={Boolean(ordering)}
              onHide={() => setOrdering(null)}
              onConfirm={() => createOrder(reload)}
              actionName="Create Production Order"
              variant="primary"
              icon="solar:add-circle-broken"
              itemName={ordering?.item_name}
              message={
                ordering
                  ? `A draft production order for ${qty(ordering.suggested_quantity)} ${ordering.uom_symbol}${ordering.sales_order ? ` against ${ordering.sales_order.order_no}` : ''}.`
                  : ''
              }
              submitting={busy}
            />
            <ActionConfirmModal
              show={archiving}
              onHide={() => setArchiving(false)}
              onConfirm={() => archiveRun(reload)}
              actionName="Archive"
              variant="secondary"
              icon="solar:archive-broken"
              itemName={doc.run_no}
              message="Archive this run? Its lines can no longer be acted on."
              submitting={busy}
            />
            <MrpRequisitionModal
              show={requisitionModal.open}
              onHide={requisitionModal.hide}
              run={doc}
              lines={pickedLines}
              onSaved={() => {
                requisitionModal.hide();
                setPicked(new Set());
                reload?.();
              }}
            />
          </>
        );
      }}
    />
  );
}
