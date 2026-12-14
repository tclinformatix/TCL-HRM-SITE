'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Col, Form, Row, Spinner } from 'react-bootstrap';
import {
  AppButton,
  AppModal,
  IconifyIcon,
  TableView,
  UniversalDatePicker,
  readEventValue,
  todayDhaka,
} from '@/core';
import { bankApi } from '../utils/bankApi';
import { fmt, toArray } from '../utils/helper';
import { useAccountHistoryTableConfig } from '../hooks/useAccountHistoryTableConfig';

const yearStart = (d) => `${(d || todayDhaka()).slice(0, 4)}-01-01`;

const Stat = ({ label, value, strong }) => (
  <div className="text-center px-2">
    <small className="text-muted d-block">{label}</small>
    <span className={`fw-semibold ${strong ? 'fs-5 text-primary' : ''}`}>
      {value == null ? '—' : fmt(value)}
    </span>
  </div>
);

/**
 * Read-only account inspector: opening / movement / closing balance for the
 * tagged ledger account as of a chosen date (auto-refreshes in real time), plus
 * a link into the General Ledger to see the underlying postings, and the
 * account's status history.
 */
const AccountDetailsModal = ({ show, account, onHide, showAlert }) => {
  const [asOf, setAsOf] = useState(() => todayDhaka());
  const [bal, setBal] = useState(null);
  const [balLoading, setBalLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [histLoading, setHistLoading] = useState(false);
  const reqId = useRef(0);

  const { columns } = useAccountHistoryTableConfig();

  // On open: reset the date and load status history once.
  useEffect(() => {
    if (!show || !account?.id) return;
    setAsOf(todayDhaka());
    setBal(null);
    let active = true;
    (async () => {
      setHistLoading(true);
      try {
        const res = await bankApi.accounts.statusHistory(account.id);
        if (active) setHistory(toArray(res));
      } catch {
        if (active) setHistory([]);
      } finally {
        if (active) setHistLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [show, account]);

  // Real-time balance: reload (debounced) whenever the date changes — no button.
  useEffect(() => {
    if (!show || !account?.id || !asOf) return;
    const id = ++reqId.current;
    const t = setTimeout(async () => {
      setBalLoading(true);
      try {
        const data = await bankApi.accounts.glBalance(account.id, asOf);
        if (id === reqId.current) setBal(data);
      } catch (err) {
        if (id === reqId.current) {
          setBal(null);
          showAlert?.(err.message || 'Failed to load balance', 'danger');
        }
      } finally {
        if (id === reqId.current) setBalLoading(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [show, account, asOf, showAlert]);

  const openLedger = useCallback(() => {
    if (!bal?.tagged_ledger_account || !bal?.company) {
      showAlert?.('This account has no tagged ledger to view.', 'warning');
      return;
    }
    const qs = new URLSearchParams({
      company: bal.company,
      start_date: yearStart(asOf),
      end_date: asOf,
      code: bal.tagged_account_code || '',
      name: bal.tagged_account_name || '',
    });
    window.open(
      `/accounting/accounting-reports/general-ledger/${bal.tagged_ledger_account}?${qs.toString()}`,
      '_blank'
    );
  }, [bal, asOf, showAlert]);

  const hasTagged = Boolean(bal?.tagged_ledger_account);

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      showSubmit={false}
      cancelLabel="Close"
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:eye-broken" /> {account?.account_name || account?.account_number}
        </span>
      }
    >
      <Row className="g-2 align-items-end mb-3">
        <Col md={7}>
          <small className="text-muted d-block">Tagged GL account</small>
          <span className="fw-semibold">
            {bal?.tagged_account_code
              ? `${bal.tagged_account_code} · ${bal.tagged_account_name || ''}`
              : '—'}
          </span>
        </Col>
        <Col md={5}>
          <Form.Label className="mb-1 small d-flex align-items-center gap-1">
            Balance as of {balLoading && <Spinner animation="border" size="sm" />}
          </Form.Label>
          <UniversalDatePicker
            type="date"
            value={asOf}
            onChange={(e) => setAsOf(readEventValue(e))}
            max={todayDhaka()}
          />
        </Col>
      </Row>

      <div className="border rounded py-3 mb-2 d-flex justify-content-around align-items-center flex-wrap gap-2">
        <Stat label="Opening Balance" value={bal?.opening_balance} />
        <IconifyIcon icon="solar:alt-arrow-right-broken" className="text-muted d-none d-md-block" />
        <Stat label={`Debit (${asOf})`} value={bal?.period_debit} />
        <Stat label={`Credit (${asOf})`} value={bal?.period_credit} />
        <IconifyIcon icon="solar:alt-arrow-right-broken" className="text-muted d-none d-md-block" />
        <Stat label="Closing Balance" value={bal?.closing_balance} strong />
      </div>

      <div className="d-flex justify-content-between align-items-center mb-3">
        <small className="text-muted">
          Opening is the carried-forward balance before the date; closing includes that date&apos;s
          postings. Figures cover POSTED entries only.
        </small>
        <AppButton
          variant="soft-primary"
          size="sm"
          onClick={openLedger}
          disabled={!hasTagged}
          className="flex-shrink-0 ms-2"
        >
          <IconifyIcon icon="solar:book-broken" /> View Ledger
        </AppButton>
      </div>

      <hr />
      <h6 className="text-muted mb-2">Status History</h6>
      <TableView
        data={history}
        columns={columns}
        loading={histLoading}
        bordered
        showSerial={false}
        emptyText="No status changes recorded."
      />
    </AppModal>
  );
};

export default AccountDetailsModal;
