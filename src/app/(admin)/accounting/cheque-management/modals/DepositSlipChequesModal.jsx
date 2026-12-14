'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Badge, Form, Table } from 'react-bootstrap';
import { AppButton, AppModal, IconifyIcon, showToast } from '@/core';
import { chequeApi } from '../utils/chequeApi';
import { STATUS_COLORS, fmt, toArray } from '../utils/helper';

/**
 * Add received cheques to a deposit slip. Candidates = incoming cheques in
 * RECEIVED / DEPOSITED state for the company that aren't already on a slip.
 */
const DepositSlipChequesModal = ({
  slip,
  companyId,
  autoSelectChequeId,
  onHide,
  onSaved,
  showAlert,
}) => {
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState({});
  const [busy, setBusy] = useState(false);

  const selectAllRef = useRef(null);

  useEffect(() => {
    if (selectAllRef.current) {
      const selectedCount = candidates.filter((c) => selected[c.id]).length;
      selectAllRef.current.indeterminate =
        selectedCount > 0 && selectedCount < candidates.length;
    }
  }, [selected, candidates]);

  useEffect(() => {
    if (!slip) {
      setCandidates([]);
      setSelected({});
      return;
    }
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const res = await chequeApi.lookups.depositSlipUtils(companyId);
        if (!active) return;
        const list = toArray(res?.cheques);
        setCandidates(list);
        if (autoSelectChequeId) {
          setSelected({ [autoSelectChequeId]: true });
        } else {
          setSelected({});
        }
      } catch (e) {
        if (active) showToast(e.message || 'Failed to load candidate cheques', 'danger');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [slip, companyId, autoSelectChequeId]);

  const chosen = useMemo(() => Object.keys(selected).filter((k) => selected[k]), [selected]);

  const save = async () => {
    if (chosen.length === 0) return;
    try {
      setBusy(true);
      await chequeApi.slips.addCheques(slip.id, chosen);
      if (showAlert) showAlert(`${chosen.length} cheque(s) added`, 'success');
      else showToast(`${chosen.length} cheque(s) added`, 'success');
      onSaved?.();
    } catch (e) {
      showToast(e.message || 'Failed to add cheques', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppModal
      show={Boolean(slip)}
      onHide={onHide}
      size="lg"
      scrollable
      loading={loading}
      loadingMessage="Loading available cheques..."
      onSubmit={save}
      submitting={busy}
      submitDisabled={busy || chosen.length === 0}
      submitLabel={busy ? 'Adding…' : `Add ${chosen.length || ''} cheque(s)`}
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:add-square-broken" /> Add Cheques · {slip?.slip_number}
        </span>
      }
    >
      {candidates.length === 0 ? (
        <p className="text-muted text-center mb-0">No received cheques available to deposit.</p>
      ) : (
        <>
          <div className="d-flex justify-content-between align-items-center mb-2 px-1">
            <span className="text-muted small">{candidates.length} cheque(s) available</span>
            <AppButton
              variant="soft-primary"
              size="sm"
              type="button"
              className="py-1 px-2 text-xs"
              onClick={() => {
                const allSelected =
                  candidates.length > 0 && candidates.every((c) => Boolean(selected[c.id]));
                const next = {};
                candidates.forEach((c) => {
                  next[c.id] = !allSelected;
                });
                setSelected(next);
              }}
            >
              {candidates.length > 0 && candidates.every((c) => Boolean(selected[c.id]))
                ? 'Deselect All'
                : 'Select All'}
            </AppButton>
          </div>
          <Table size="sm" className="align-middle mb-0">
            <thead>
              <tr>
                <th style={{ width: 40 }}>
                  <input
                    type="checkbox"
                    ref={selectAllRef}
                    className="form-check-input"
                    checked={
                      candidates.length > 0 && candidates.every((c) => Boolean(selected[c.id]))
                    }
                    onChange={(e) => {
                      const checked = e.target.checked;
                      const next = {};
                      candidates.forEach((c) => {
                        next[c.id] = checked;
                      });
                      setSelected(next);
                    }}
                  />
                </th>
                <th>Cheque No</th>
                <th>Drawer</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {candidates.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Form.Check
                      checked={Boolean(selected[c.id])}
                      onChange={(e) => setSelected((p) => ({ ...p, [c.id]: e.target.checked }))}
                    />
                  </td>
                  <td>{c.cheque_number}</td>
                  <td>{c.drawer_name || '—'}</td>
                  <td>{fmt(c.amount)}</td>
                  <td>
                    <Badge bg={STATUS_COLORS[c.status] || 'info'}>
                      {c.status_display || c.status || 'Received'}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </>
      )}
    </AppModal>
  );
};

export default DepositSlipChequesModal;
