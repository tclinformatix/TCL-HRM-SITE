'use client';

import React, { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CrudListPage, useCrudList, useModal } from '@/core';
import usePayrollDisbursementPermissions from '@/hooks/usePayrollDisbursementPermissions';
import { PAYROLL_RECORD_MANAGEMENT_CONFIG } from './config/module.config';
import { payrollRecordApi } from './utils/payrollRecordApi';
import { usePayrollRecordTableConfig } from './hooks/usePayrollRecordTableConfig';
import ExportPayrollRecordModal from './modals/ExportPayrollRecordModal';
import RunRecordsModal from './modals/RunRecordsModal';
import PayrollRecordDetailModal from './modals/PayrollRecordDetailModal';

export default function PayrollRecordManagementPage() {
  const router = useRouter();
  const crud = useCrudList(PAYROLL_RECORD_MANAGEMENT_CONFIG, payrollRecordApi);
  const { can } = crud;
  const { can: disbursementCan } = usePayrollDisbursementPermissions();

  const [selectedPayrollRun, setSelectedPayrollRun] = useState(null);
  const [detailRecordId, setDetailRecordId] = useState(null);

  const recordsModal = useModal();
  const exportModal = useModal();
  const detailModal = useModal();

  const handleViewRecords = useCallback(
    (run) => {
      if (!run || run.status === 'DRAFT') return;
      setSelectedPayrollRun(run);
      recordsModal.show();
    },
    [recordsModal]
  );

  const handleOpenExport = useCallback(
    (run) => {
      if (!run || run.status === 'DRAFT') return;
      setSelectedPayrollRun(run);
      exportModal.show();
    },
    [exportModal]
  );

  const handleDisburse = useCallback(
    (run) => {
      if (!run?.id) return;
      router.push(`/payroll/payroll-disbursement/${run.id}?company_id=${run.company}`);
    },
    [router]
  );

  const { columns, actions } = usePayrollRecordTableConfig({
    onViewRecords: handleViewRecords,
    onExport: handleOpenExport,
    onDisburse: disbursementCan.markAsPay ? handleDisburse : null,
    canExport: Boolean(can.export),
  });

  return (
    <CrudListPage
      config={PAYROLL_RECORD_MANAGEMENT_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      tableTitle="Payroll Runs"
      titleIcon="solar:bill-list-broken"
      emptyText="No payroll runs match your current filters."
      isNavigation={false}
      onView={handleViewRecords}
      onRowClick={handleViewRecords}
      canExport={false}
      viewportLocked={false}
    >
      <RunRecordsModal
        show={recordsModal.open}
        onHide={recordsModal.hide}
        payrollRun={selectedPayrollRun}
        canExport={can.export}
        onOpenExport={(run) => {
          setSelectedPayrollRun(run);
          exportModal.show();
        }}
        onViewRecord={(recordId) => {
          setDetailRecordId(recordId);
          detailModal.show();
        }}
      />

      <ExportPayrollRecordModal
        show={exportModal.open}
        onHide={exportModal.hide}
        payrollRun={selectedPayrollRun}
        canExport={can.export}
      />

      <PayrollRecordDetailModal
        show={detailModal.open}
        onHide={() => {
          detailModal.hide();
          setDetailRecordId(null);
        }}
        recordId={detailRecordId}
      />
    </CrudListPage>
  );
}
