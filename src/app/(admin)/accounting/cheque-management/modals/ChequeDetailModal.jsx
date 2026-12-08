'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Badge, Col, Collapse, Row } from 'react-bootstrap';
import { AppButton, AppModal, IconifyIcon, StatusBadge, showToast } from '@/core';
import { chequeApi } from '../utils/chequeApi';
import { chequePrintApi } from '../utils/chequePrintApi';
import { STATUS_COLORS, fmt, toArray } from '../utils/helper';

const Field = ({ label, children }) => (
  <div className="mb-2">
    <div className="text-muted small">{label}</div>
    <div className="fw-semibold">{children ?? '—'}</div>
  </div>
);

/** Read-only cheque detail with status-history timeline and links to its GL entries. */
const ChequeDetailModal = ({ chequeId, onHide, canPrint = false, onPrint }) => {
  const [cheque, setCheque] = useState(null);
  const [printLogs, setPrintLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusExpanded, setStatusExpanded] = useState(false);
  const [printExpanded, setPrintExpanded] = useState(false);

  useEffect(() => {
    if (!chequeId) {
      setCheque(null);
      setPrintLogs([]);
      return;
    }
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const [data, logs] = await Promise.all([
          chequeApi.cheques.get(chequeId),
          chequePrintApi.cheque.printLog(chequeId).catch(() => ({ results: [] })),
        ]);
        if (!active) return;
        setCheque(data?.data ?? data);
        setPrintLogs(toArray(logs?.results ?? logs?.data ?? logs));
      } catch (e) {
        if (active) showToast(e.message || 'Failed to load cheque details', 'danger');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [chequeId]);

  const showPrintBtn = Boolean(
    canPrint && onPrint && cheque?.direction === 'ISSUED' && cheque?.status !== 'CANCELLED'
  );

  return (
    <AppModal
      show={Boolean(chequeId)}
      onHide={onHide}
      size="lg"
      showSubmit={false}
      cancelLabel="Close"
      loading={loading || (Boolean(chequeId) && !cheque)}
      loadingMessage="Loading cheque details..."
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:bill-list-broken" />
          Cheque {cheque ? `#${cheque.cheque_number}` : ''}
        </span>
      }
      extraRight={
        showPrintBtn ? (
          <AppButton variant="soft-info" icon="solar:printer-broken" onClick={() => onPrint(cheque)}>
            {(cheque.print_count || 0) > 0
              ? `Reprint (printed ${cheque.print_count}×)`
              : 'Print Cheque'}
          </AppButton>
        ) : null
      }
    >
      {cheque && (
        <>
          <div className="d-flex align-items-center gap-2 mb-3">
            <StatusBadge value={cheque.status} status_display={cheque.status_display} />
            <StatusBadge
              value={cheque.direction}
              status_display={
                cheque.direction_display || (cheque.direction === 'ISSUED' ? 'Issued' : 'Received')
              }
              variant={cheque.direction === 'ISSUED' ? 'primary' : 'info'}
            />
            {cheque.is_post_dated && <Badge bg="warning">PDC</Badge>}
            <span className="ms-auto h5 mb-0">{fmt(cheque.amount)}</span>
          </div>

          <Row>
            <Col md={4}>
              <Field label="Payee">{cheque.payee_name}</Field>
            </Col>
            <Col md={4}>
              <Field label="Drawer">{cheque.drawer_name}</Field>
            </Col>
            <Col md={4}>
              <Field label="Print count">{cheque.print_count ?? 0}</Field>
            </Col>
            <Col md={4}>
              <Field label="Cheque date">{cheque.cheque_date}</Field>
            </Col>
            <Col md={4}>
              <Field label="Received / issued">{cheque.received_or_issued_date}</Field>
            </Col>
            <Col md={4}>
              <Field label="Clearing date">{cheque.clearing_date}</Field>
            </Col>
            <Col md={4}>
              <Field label="Presented">{cheque.presented_date}</Field>
            </Col>
            <Col md={4}>
              <Field label="Deposited">{cheque.deposited_date}</Field>
            </Col>
            <Col md={4}>
              <Field label="Cleared">{cheque.cleared_date}</Field>
            </Col>
            {cheque.bounce_reason && (
              <Col md={12}>
                <Field label="Bounce">
                  {cheque.bounce_reason} — {cheque.bounce_note}
                </Field>
              </Col>
            )}
            {cheque.remarks && (
              <Col md={12}>
                <Field label="Remarks">{cheque.remarks}</Field>
              </Col>
            )}
          </Row>

          {/* Cross-links to the GL entries this cheque posted */}
          <div className="d-flex gap-2 flex-wrap my-3">
            {cheque.posted_journal_id && (
              <Link
                href={`/accounting/voucher-details/${cheque.posted_journal_id}`}
                className="btn btn-soft-primary btn-sm"
              >
                <IconifyIcon icon="solar:notebook-broken" /> Stage-1 journal entry
              </Link>
            )}
            {cheque.clearing_journal_entry && (
              <Link
                href={`/accounting/voucher-details/${cheque.clearing_journal_entry}`}
                className="btn btn-soft-success btn-sm"
              >
                <IconifyIcon icon="solar:check-circle-broken" /> Clearing journal entry
              </Link>
            )}
          </div>

          <button
            type="button"
            className="btn w-100 d-flex align-items-center justify-content-between text-start mt-4 mb-3 py-2.5 px-3 border border-secondary border-opacity-25 rounded-2 bg-light-subtle shadow-none text-body"
            onClick={() => setStatusExpanded(!statusExpanded)}
          >
            <div className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:history-broken" className="text-primary fs-18" />
              <span className="fw-semibold text-body">Status History</span>
              <span className="badge bg-secondary-subtle text-body border border-secondary-subtle px-2 py-0.5 font-11 rounded-pill">
                {(cheque.status_history || []).length}
              </span>
            </div>
            <IconifyIcon
              icon={statusExpanded ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'}
              className="text-muted fs-18"
            />
          </button>
          <Collapse in={statusExpanded}>
            <div>
              {(cheque.status_history || []).length === 0 ? (
                <p className="text-muted small mb-0 ps-3 pb-2">No history.</p>
              ) : (
                <div className="position-relative ps-2">
                  {cheque.status_history.map((h, i) => {
                    const color = STATUS_COLORS[h.to_status] || 'secondary';
                    return (
                      <div key={i} className="position-relative ps-4 pb-3">
                        {i !== cheque.status_history.length - 1 && (
                          <div
                            className="position-absolute start-0 top-0 bottom-0 border-start border-2 border-dashed border-secondary border-opacity-25"
                            style={{ left: '9px', top: '24px' }}
                          />
                        )}

                        <div
                          className={`position-absolute rounded-circle d-flex align-items-center justify-content-center bg-body border border-2 border-${color}`}
                          style={{ left: '0px', top: '4px', width: '20px', height: '20px', zIndex: 1 }}
                        >
                          <div
                            className={`rounded-circle bg-${color}`}
                            style={{ width: '8px', height: '8px' }}
                          />
                        </div>

                        <div className="ps-2">
                          <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                            <span className="small text-muted fw-normal">
                              {h.from_status || '—'}
                            </span>
                            <IconifyIcon
                              icon="solar:arrow-right-broken"
                              className="text-muted"
                              style={{ fontSize: '12px' }}
                            />
                            <StatusBadge value={h.to_status} />
                            {h.action_note && (
                              <span className="text-secondary small ms-1 bg-body-tertiary px-2 py-0.5 rounded border border-secondary border-opacity-25">
                                {h.action_note}
                              </span>
                            )}
                          </div>
                          <div className="text-muted small d-flex align-items-center gap-2 flex-wrap">
                            <span className="fw-medium text-body">
                              {h.acted_by_name || 'System'}
                            </span>
                            <span className="text-muted">·</span>
                            <span>{h.acted_at ? new Date(h.acted_at).toLocaleString() : ''}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Collapse>

          {printLogs.length > 0 && (
            <>
              <button
                type="button"
                className="btn w-100 d-flex align-items-center justify-content-between text-start mt-4 mb-3 py-2.5 px-3 border border-secondary border-opacity-25 rounded-2 bg-light-subtle shadow-none text-body"
                onClick={() => setPrintExpanded(!printExpanded)}
              >
                <div className="d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:printer-broken" className="text-info fs-18" />
                  <span className="fw-semibold text-body">Print History</span>
                  <span className="badge bg-secondary-subtle text-body border border-secondary-subtle px-2 py-0.5 font-11 rounded-pill">
                    {printLogs.length}
                  </span>
                </div>
                <IconifyIcon
                  icon={printExpanded ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'}
                  className="text-muted fs-18"
                />
              </button>
              <Collapse in={printExpanded}>
                <div>
                  <div className="position-relative ps-2">
                    {printLogs.map((p, idx) => {
                      const color = p.is_reprint ? 'warning' : 'info';
                      return (
                        <div key={p.id} className="position-relative ps-4 pb-3">
                          {idx !== printLogs.length - 1 && (
                            <div
                              className="position-absolute start-0 top-0 bottom-0 border-start border-2 border-dashed border-secondary border-opacity-25"
                              style={{ left: '9px', top: '24px' }}
                            />
                          )}
                          <div
                            className={`position-absolute rounded-circle d-flex align-items-center justify-content-center bg-body border border-2 border-${color}`}
                            style={{ left: '0px', top: '4px', width: '20px', height: '20px', zIndex: 1 }}
                          >
                            <IconifyIcon
                              icon={
                                p.is_reprint
                                  ? 'solar:refresh-square-broken'
                                  : 'solar:printer-broken'
                              }
                              className={`text-${color}`}
                              style={{ fontSize: '10px' }}
                            />
                          </div>
                          <div className="ps-2">
                            <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                              <Badge
                                bg={color}
                                className="fw-semibold px-2 py-1"
                                style={{ fontSize: '11px' }}
                              >
                                {p.is_reprint ? 'Reprint' : 'Print'}
                              </Badge>
                              {p.template_name && (
                                <span className="text-secondary small fw-medium ms-1">
                                  Template: {p.template_name}
                                </span>
                              )}
                              {p.reason && (
                                <span className="text-danger small bg-danger-subtle px-2 py-0.5 rounded border border-danger-subtle ms-2">
                                  Reason: {p.reason}
                                </span>
                              )}
                            </div>
                            <div className="text-muted small d-flex align-items-center gap-2 flex-wrap">
                              <span className="fw-medium text-body">
                                {p.printed_by_name || 'System'}
                              </span>
                              <span className="text-muted">·</span>
                              <span>
                                {p.printed_at ? new Date(p.printed_at).toLocaleString() : ''}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </Collapse>
            </>
          )}
        </>
      )}
    </AppModal>
  );
};

export default ChequeDetailModal;
