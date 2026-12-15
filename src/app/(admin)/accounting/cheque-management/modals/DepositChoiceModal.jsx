'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Col, Form, Row, Spinner } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import {
  AppModal,
  IconifyIcon,
  UniversalSearchableDropdown,
  readEventValue,
  showToast,
  useUrlFilter,
  useWorkspaceScope,
} from '@/core';
import { fmt, toArray } from '../utils/helper';
import { chequeApi } from '../utils/chequeApi';

const DepositChoiceModal = ({ show, cheque, companyId, onHide }) => {
  const workspace = useWorkspaceScope({ optional: true });
  const patchUrl = useUrlFilter();
  const [choice, setChoice] = useState('existing');
  const [selectedSlipId, setSelectedSlipId] = useState('');
  const [hoveredCard, setHoveredCard] = useState(null);
  const lastErrorAtRef = useRef(0);

  useEffect(() => {
    if (show) {
      setChoice('existing');
      setSelectedSlipId('');
      setHoveredCard(null);
    }
  }, [show]);

  const {
    data: slips = [],
    isLoading: loading,
    error,
    errorUpdatedAt,
  } = useQuery({
    queryKey: ['cheque-deposit-slips', companyId],
    queryFn: async () => {
      const res = await chequeApi.lookups.chequeUtils({
        company_id: companyId,
        deposit_slips: 'true',
      });
      return toArray(res?.deposit_slips);
    },
    enabled: Boolean(show && companyId && choice === 'existing'),
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (!error || !errorUpdatedAt || lastErrorAtRef.current === errorUpdatedAt) return;
    lastErrorAtRef.current = errorUpdatedAt;
    showToast(error.message || 'Failed to load deposit slips', 'danger');
  }, [error, errorUpdatedAt]);

  const slipOptions = useMemo(
    () =>
      slips.map((s) => ({
        value: String(s.id),
        label: `${s.slip_number} (${s.deposit_date})`,
      })),
    [slips]
  );

  if (!cheque) return null;

  const handleConfirm = () => {
    const params =
      choice === 'new'
        ? { openDeposit: 'true' }
        : {
            openDepositSlipId: selectedSlipId,
            autoSelectChequeId: String(cheque.id),
          };

    if (choice === 'existing' && !selectedSlipId) return;
    if (cheque.bank_account) {
      params.bank = String(cheque.bank_account);
    }

    if (workspace?.navigateTab) {
      workspace.navigateTab('slips', { params });
    } else {
      patchUrl({ tab: 'slips', direction: '', status: '', ...params });
    }
    onHide();
  };

  const isConfirmDisabled = choice === 'existing' && (!selectedSlipId || loading);

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="md"
      onSubmit={handleConfirm}
      submitLabel="Proceed"
      submitDisabled={isConfirmDisabled}
      title={
        <span className="d-flex align-items-center gap-2">
          <div
            className="bg-info-subtle text-info p-2 rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: 38, height: 38 }}
          >
            <IconifyIcon icon="solar:download-minimalistic-broken" className="fs-4" />
          </div>
          <div>
            <div className="fs-5 fw-semibold text-body">Deposit Cheque</div>
            <div className="text-muted fs-12 fw-normal">
              Cheque No: {cheque.cheque_number} • Amount: {fmt(cheque.amount)}
            </div>
          </div>
        </span>
      }
    >
      <Row className="g-3 mb-3">
        <Col xs={6}>
          <div
            className="p-3 border rounded-3 text-center h-100 transition-all d-flex flex-column align-items-center justify-content-center"
            onClick={() => setChoice('existing')}
            onMouseEnter={() => setHoveredCard('existing')}
            onMouseLeave={() => setHoveredCard(null)}
            style={{
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              borderWidth: '2px',
              borderColor:
                choice === 'existing'
                  ? 'var(--bs-primary)'
                  : hoveredCard === 'existing'
                    ? 'var(--bs-primary-border-subtle)'
                    : 'var(--bs-border-color-translucent)',
              backgroundColor:
                choice === 'existing' ? 'var(--bs-primary-bg-subtle)' : 'var(--bs-tertiary-bg)',
              transform: hoveredCard === 'existing' ? 'translateY(-2px)' : 'translateY(0)',
              boxShadow:
                choice === 'existing' || hoveredCard === 'existing'
                  ? '0 4px 12px rgba(0,0,0,0.05)'
                  : 'none',
            }}
          >
            <div
              className="bg-white text-primary rounded-circle p-2 mb-2 d-flex align-items-center justify-content-center shadow-sm"
              style={{ width: 44, height: 44 }}
            >
              <IconifyIcon icon="solar:bill-check-broken" className="fs-3" />
            </div>
            <div className="fw-semibold text-dark fs-14 mb-1">Existing Deposit Slip</div>
            <div className="text-muted fs-11 px-1 line-clamp-2">Add to an existing slip</div>
          </div>
        </Col>
        <Col xs={6}>
          <div
            className="p-3 border rounded-3 text-center h-100 transition-all d-flex flex-column align-items-center justify-content-center"
            onClick={() => setChoice('new')}
            onMouseEnter={() => setHoveredCard('new')}
            onMouseLeave={() => setHoveredCard(null)}
            style={{
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              borderWidth: '2px',
              borderColor:
                choice === 'new'
                  ? 'var(--bs-primary)'
                  : hoveredCard === 'new'
                    ? 'var(--bs-primary-border-subtle)'
                    : 'var(--bs-border-color-translucent)',
              backgroundColor:
                choice === 'new' ? 'var(--bs-primary-bg-subtle)' : 'var(--bs-tertiary-bg)',
              transform: hoveredCard === 'new' ? 'translateY(-2px)' : 'translateY(0)',
              boxShadow:
                choice === 'new' || hoveredCard === 'new'
                  ? '0 4px 12px rgba(0,0,0,0.05)'
                  : 'none',
            }}
          >
            <div
              className="bg-white text-primary rounded-circle p-2 mb-2 d-flex align-items-center justify-content-center shadow-sm"
              style={{ width: 44, height: 44 }}
            >
              <IconifyIcon icon="solar:add-circle-broken" className="fs-3" />
            </div>
            <div className="fw-semibold text-dark fs-14 mb-1">New Deposit Slip</div>
            <div className="text-muted fs-11 px-1 line-clamp-2">Create a new slip</div>
          </div>
        </Col>
      </Row>

      {choice === 'existing' && (
        <div className="mt-3 p-3 bg-light rounded-3 border">
          {loading ? (
            <div className="d-flex align-items-center justify-content-center py-3 gap-2">
              <Spinner animation="border" size="sm" variant="primary" />
              <span className="text-muted fs-13">Loading existing slips...</span>
            </div>
          ) : slips.length === 0 ? (
            <div className="d-flex align-items-center gap-2 text-warning fs-13 py-1">
              <IconifyIcon icon="solar:danger-triangle-broken" className="fs-4" />
              <span>
                No existing deposit slips found. Please select &quot;New Deposit Slip&quot; option
                instead.
              </span>
            </div>
          ) : (
            <Form.Group>
              <UniversalSearchableDropdown
                label="Select Deposit Slip"
                required
                options={slipOptions}
                value={selectedSlipId}
                onChange={(e) => setSelectedSlipId(readEventValue(e))}
                placeholder="Choose an existing deposit slip..."
                showIcon={false}
              />
            </Form.Group>
          )}
        </div>
      )}
    </AppModal>
  );
};

export default DepositChoiceModal;
