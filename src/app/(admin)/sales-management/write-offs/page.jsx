'use client';

import { Suspense, useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  CrudListPage,
  WorkflowActionModal,
  formatAmount,
  showToast,
  useCrudList,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { writeOffCrudApi } from '../_shared/salesO2cApi';
import { WRITE_OFFS_CONFIG } from './config/module.config';
import { WRITE_OFF_DETAIL_CONFIG } from './config/detail.config';
import { useWriteOffTableConfig } from './hooks/useWriteOffTableConfig';

/**
 * Write-off approval queue. Write-offs are raised from Collections; a second person holding
 * ('write-offs', 'approve') posts them here (Dr Bad debt / Cr Receivable).
 */
function WriteOffsContent() {
  const router = useRouter();
  const crud = useCrudList(WRITE_OFFS_CONFIG, writeOffCrudApi);

  const [confirm, setConfirm] = useState(null);
  const [reverse, setReverse] = useState(null);
  const [busy, setBusy] = useState(false);

  const { data: lookupRes } = useQuery({
    queryKey: ['write-offs-me', crud.company],
    enabled: Boolean(crud.company),
    staleTime: 60_000,
    queryFn: () => writeOffCrudApi.getLookups(crud.company).catch(() => null),
  });
  const me = lookupRes?.data?.employee_id ?? null;

  const handleOpenCustomer = useCallback(
    (row) => {
      if (!row?.customer) return;
      router.push(
        `/sales-management/collections?company=${crud.company}&customer=${row.customer}`
      );
    },
    [crud.company, router]
  );

  const act = useCallback(
    async (row, path, body) => {
      setBusy(true);
      try {
        const res = await writeOffCrudApi.postAction(row.id, path, body);
        showToast(res?.message || 'Done', 'success');
        setConfirm(null);
        setReverse(null);
        await crud.refetch();
      } catch (err) {
        showToast(err?.message || 'Action failed', 'danger');
      } finally {
        setBusy(false);
      }
    },
    [crud]
  );

  const { columns, actions } = useWriteOffTableConfig({
    can: crud.can,
    currentEmployeeId: me,
    onOpenCustomer: handleOpenCustomer,
    onConfirmAction: setConfirm,
    onReverseAction: setReverse,
  });

  return (
    <>
      <CrudListPage
        config={WRITE_OFFS_CONFIG}
        crud={crud}
        columns={columns}
        actions={actions}
        isNavigation={false}
        detailConfig={WRITE_OFF_DETAIL_CONFIG}
        titleIcon="solar:document-text-broken"
        tableTitle="Write-offs"
        tableProps={{
          rowClassName: 'entity-list-row cursor-pointer',
          selectCompanyText: 'Select A Company To Load Write-offs.',
        }}
      />

      <ActionConfirmModal
        show={Boolean(confirm)}
        onHide={() => !busy && setConfirm(null)}
        onConfirm={() => act(confirm.row, confirm.path)}
        submitting={busy}
        actionName={confirm?.path === 'post' ? 'Post Write-off' : 'Cancel Write-off'}
        variant={confirm?.path === 'post' ? 'success' : 'danger'}
        icon={
          confirm?.path === 'post'
            ? 'solar:check-circle-broken'
            : 'solar:close-circle-broken'
        }
        itemName={confirm?.row?.document_no}
        message={
          confirm?.path === 'post'
            ? `Write off ${formatAmount(confirm?.row?.amount)} of ${confirm?.row?.target_reference}? Bad debt is charged and the receivable is reduced.`
            : 'Drop this draft write-off?'
        }
      />

      <WorkflowActionModal
        show={Boolean(reverse)}
        onHide={() => !busy && setReverse(null)}
        title="Reverse Write-off"
        submitLabel="Reverse"
        variant="warning"
        icon="solar:undo-left-round-broken"
        irreversible
        requiresReason
        reasonLabel="Reversal Reason"
        reasonPlaceholder="Explain why this write-off voucher is being reversed..."
        itemName={reverse?.document_no}
        message="The write-off voucher is undone and the item is open again."
        submitting={busy}
        onSubmit={({ reason }) => act(reverse, 'reverse', { reason })}
      />
    </>
  );
}

export default function WriteOffsPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Sales Management"
          title="Write-offs"
          message="Loading write-offs…"
        />
      }
    >
      <WriteOffsContent />
    </Suspense>
  );
}
