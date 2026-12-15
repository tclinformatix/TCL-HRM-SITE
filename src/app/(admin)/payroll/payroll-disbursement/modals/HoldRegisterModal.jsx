'use client';

import React, { useEffect, useState } from 'react';
import { ButtonGroup } from 'react-bootstrap';
import { AppButton, AppModal, showToast, useModal, useServerQueryList } from '@/core';
import HoldsTable from '../components/HoldsTable';
import ReleaseHoldModal from './ReleaseHoldModal';
import { payrollDisbursementApi } from '../utils/payrollDisbursementApi';

/**
 * Every salary hold in a company, across runs — active and previously released.
 */
export default function HoldRegisterModal({
  show,
  onHide,
  companyId,
  canRelease = false,
  onChanged,
}) {
  const [status, setStatus] = useState('ACTIVE');
  const [selectedIds, setSelectedIds] = useState([]);
  const releaseModal = useModal();

  const list = useServerQueryList(
    ['payroll-disbursement', 'hold-register', companyId],
    payrollDisbursementApi.holds,
    {
      params: { company_id: companyId, status },
      pageSize: 10,
      enabled: Boolean(show && companyId),
      onError: (err) => showToast(err?.message || 'Could not load the hold register.', 'danger'),
    }
  );
  const holds = list.rows;
  const load = list.reload;

  useEffect(() => {
    if (show) setSelectedIds([]);
  }, [show]);

  return (
    <>
      <AppModal
        show={show && !releaseModal.open}
        onHide={onHide}
        title="Salary Hold Register"
        size="xl"
        showSubmit={false}
        cancelLabel="Close"
        onRefresh={load}
        refreshing={list.loading}
        extraFooterContent={
          canRelease && status === 'ACTIVE' ? (
            <AppButton
              variant="success"
              icon="solar:lock-unlocked-broken"
              disabled={selectedIds.length === 0}
              onClick={releaseModal.show}
            >
              Release {selectedIds.length || ''} Selected
            </AppButton>
          ) : null
        }
      >
        <div className="d-flex justify-content-between align-items-center mb-3">
          <ButtonGroup size="sm">
            {[
              ['ACTIVE', 'On hold'],
              ['RELEASED', 'Released'],
              ['', 'All'],
            ].map(([value, label]) => (
              <AppButton
                key={label}
                size="sm"
                variant={status === value ? 'primary' : 'outline-primary'}
                onClick={() => {
                  setStatus(value);
                  setSelectedIds([]);
                }}
              >
                {label}
              </AppButton>
            ))}
          </ButtonGroup>
          <span className="text-muted fs-12">{list.pagination.totalRecords} hold(s)</span>
        </div>
        <HoldsTable
          holds={holds}
          list={list}
          loading={list.loading}
          showRun
          selectable={canRelease}
          selectedIds={selectedIds}
          onToggle={(id) =>
            setSelectedIds((prev) =>
              prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]
            )
          }
          onToggleAll={(checked, ids) => setSelectedIds(checked ? ids : [])}
          emptyText={
            status === 'ACTIVE' ? 'No salary is on hold in this company.' : 'No holds.'
          }
        />
      </AppModal>

      <ReleaseHoldModal
        show={releaseModal.open}
        onHide={releaseModal.hide}
        holdIds={selectedIds}
        onReleased={() => {
          setSelectedIds([]);
          load();
          onChanged?.();
        }}
      />
    </>
  );
}
