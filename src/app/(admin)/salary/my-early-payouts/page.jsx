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

import { MY_EARLY_PAYOUTS_CONFIG } from './config/module.config';
import { myEarlyPayoutApi } from './utils/myEarlyPayoutApi';
import { useMyEarlyPayoutTableConfig } from './hooks/useMyEarlyPayoutTableConfig';
import CreateMyEarlyPayoutModal from './modals/CreateMyEarlyPayoutModal';
import EditMyEarlyPayoutModal from './modals/EditMyEarlyPayoutModal';

export default function MyEarlyPayoutsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const patchUrl = useUrlFilter();

  const crud = useCrudList(MY_EARLY_PAYOUTS_CONFIG, myEarlyPayoutApi, {
    defaultPageSize: 10,
    recordLabel: MY_EARLY_PAYOUTS_CONFIG.recordLabel,
  });

  const can = crud.can;
  const company = crud.company;
  const createModal = useModal();
  const [submittingCreate, setSubmittingCreate] = useState(false);
  const [prefill, setPrefill] = useState(null);

  // Arriving from My Advances with an approved payroll run: open the request
  // form pre-filled (not submitted), then drop the params so a refresh does
  // not reopen it.
  const prefillHandledRef = useRef(false);
  useEffect(() => {
    if (prefillHandledRef.current || crud.companyLoading || crud.permissionsLoading) return;
    const payrollRunId = searchParams.get('early_payout_run');
    if (!payrollRunId) return;
    prefillHandledRef.current = true;

    if (can?.create) {
      const draft = consumeEarlyPayoutDraft({ payrollRunId });
      setPrefill({
        payrollRunId,
        reason: draft?.reason || searchParams.get('early_payout_reason') || '',
        remarks: draft?.remarks || searchParams.get('early_payout_remarks') || '',
      });
      createModal.show();
    } else if (can?.view) {
      showToast('You do not have permission to request an early payout.', 'danger');
    }
    patchUrl({}, ['early_payout_run', 'early_payout_reason', 'early_payout_remarks']);
  }, [crud.companyLoading, crud.permissionsLoading, searchParams, can?.create, can?.view, createModal, patchUrl]);

  const hideCreateModal = () => {
    createModal.hide();
    setPrefill(null);
  };

  const handleCreate = async (payload, modalForm) => {
    setSubmittingCreate(true);
    try {
      const res = await myEarlyPayoutApi.create(payload);
      showToast('Early payout request created successfully.', 'success');
      hideCreateModal();
      queryClient.invalidateQueries({ queryKey: [MY_EARLY_PAYOUTS_CONFIG.queryKey] });
      const createdId = res?.id || res?.data?.id || res?.result?.id || res?.pk;
      if (createdId) {
        const resCompanyId =
          res?.company_id ?? (res?.company && typeof res.company === 'object' ? res.company.id : res?.company);
        const targetCompany = resCompanyId || payload?.company_id || company;
        try {
          NProgress?.start?.();
        } catch {}
        router.push(
          `${MY_EARLY_PAYOUTS_CONFIG.basePath}/${createdId}${targetCompany ? `?company_id=${targetCompany}` : ''}`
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

  const { columns } = useMyEarlyPayoutTableConfig();

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      tableTitle="My Early Payout Requests"
      titleIcon={MY_EARLY_PAYOUTS_CONFIG.icon}
      EditModal={EditMyEarlyPayoutModal}
      onCreateClick={() => {
        setPrefill(null);
        createModal.show();
      }}
      emptyText="No early payout requests found."
    >
      <CreateMyEarlyPayoutModal
        show={createModal.open}
        onHide={hideCreateModal}
        onSubmit={handleCreate}
        companies={crud.companies}
        preselectedCompany={company}
        submitting={submittingCreate}
        prefill={prefill}
        guideId={`${MY_EARLY_PAYOUTS_CONFIG.guideId}.create`}
      />
    </CrudListPage>
  );
}
