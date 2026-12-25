'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import NProgress from 'nprogress';
import {
  CrudListPage,
  handleFormError,
  showToast,
  useCrudList,
  useModal,
  useUrlFilter,
} from '@/core';
import { consumeEarlyPayoutDraft } from '@/components/payroll/advance/earlyPayoutDraft';

import { EMPLOYEE_EARLY_PAYOUTS_CONFIG } from './config/module.config';
import { earlyPayoutApi } from './utils/earlyPayoutApi';
import { useEarlyPayoutTableConfig } from './hooks/useEarlyPayoutTableConfig';
import CreateEarlyPayoutModal from './modals/CreateEarlyPayoutModal';

export default function EmployeeEarlyPayoutsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  const crud = useCrudList(EMPLOYEE_EARLY_PAYOUTS_CONFIG, earlyPayoutApi, {
    defaultPageSize: 10,
    recordLabel: EMPLOYEE_EARLY_PAYOUTS_CONFIG.recordLabel,
  });

  const can = crud.can;
  const company = crud.company;
  const createModal = useModal();
  const [submittingCreate, setSubmittingCreate] = useState(false);
  const [prefill, setPrefill] = useState(null);

  // Arriving from Salary Advance Management with a chosen period/employee: open the
  // request form pre-filled (not submitted), then clear URL params so reload doesn't reopen it.
  const prefillHandledRef = useRef(false);
  useEffect(() => {
    if (prefillHandledRef.current || crud.companyLoading || crud.permissionsLoading) return;
    const payrollRunId = searchParams.get('early_payout_run');
    if (!payrollRunId) return;
    prefillHandledRef.current = true;

    if (can?.create) {
      const employeeId = searchParams.get('early_payout_employee') || '';
      const draft = consumeEarlyPayoutDraft({ payrollRunId, employeeId });
      setPrefill({
        payrollRunId,
        employeeId,
        reason: draft?.reason || searchParams.get('early_payout_reason') || '',
        remarks: draft?.remarks || searchParams.get('early_payout_remarks') || '',
      });
      createModal.show();
    } else if (can?.view) {
      showToast('You do not have permission to create an early payout request.', 'danger');
    }
    patchUrl({}, [
      'early_payout_run',
      'early_payout_employee',
      'early_payout_reason',
      'early_payout_remarks',
    ]);
  }, [crud.companyLoading, crud.permissionsLoading, searchParams, can?.create, can?.view, createModal, patchUrl]);

  const hideCreateModal = () => {
    createModal.hide();
    setPrefill(null);
  };

  const handleCreate = async (payload, modalForm) => {
    setSubmittingCreate(true);
    try {
      const res = await earlyPayoutApi.create(payload);
      showToast('Early payout request created successfully.', 'success');
      hideCreateModal();
      queryClient.invalidateQueries({ queryKey: [EMPLOYEE_EARLY_PAYOUTS_CONFIG.queryKey] });
      const createdId = res?.id || res?.data?.id || res?.result?.id || res?.pk;
      if (createdId) {
        const resCompanyId =
          res?.company_id ?? (res?.company && typeof res.company === 'object' ? res.company.id : res?.company);
        const targetCompany = resCompanyId || payload?.company_id || company;
        try {
          NProgress?.start?.();
        } catch {}
        router.push(
          `${EMPLOYEE_EARLY_PAYOUTS_CONFIG.basePath}/${createdId}${targetCompany ? `?company_id=${targetCompany}` : ''}`
        );
      } else {
        crud.refetch();
      }
    } catch (err) {
      const mapFieldError = modalForm?.setError
        ? (field, errObj) => modalForm.setError(field === 'company_id' ? 'company' : field, errObj)
        : null;
      handleFormError(err, mapFieldError, 'Failed to create early payout request.');
    } finally {
      setSubmittingCreate(false);
    }
  };

  const { columns } = useEarlyPayoutTableConfig();

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      tableTitle="Employee Early Payout Requests"
      titleIcon={EMPLOYEE_EARLY_PAYOUTS_CONFIG.icon}
      onCreateClick={() => {
        setPrefill(null);
        createModal.show();
      }}
      emptyText="No early payout requests found."
    >
      <CreateEarlyPayoutModal
        show={createModal.open}
        onHide={hideCreateModal}
        onSubmit={handleCreate}
        companies={crud.companies}
        preselectedCompany={company}
        submitting={submittingCreate}
        prefill={prefill}
        guideId={`${EMPLOYEE_EARLY_PAYOUTS_CONFIG.guideId}.create`}
      />
    </CrudListPage>
  );
}
