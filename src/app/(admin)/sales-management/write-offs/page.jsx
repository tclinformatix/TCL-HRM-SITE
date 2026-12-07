'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  CrudListPage,
  LIST_ACTIONS,
  showToast,
  useCrudList,
} from '@/core';
import { ReasonModal } from '@/components/sales/DocumentParts';
import { money } from '@/components/sales/salesHelpers';
import { writeOffCrudApi } from '../_shared/salesO2cApi';
import { WRITE_OFFS_CONFIG } from './config/module.config';
import { useWriteOffTableConfig } from './hooks/useWriteOffTableConfig';

/**
 * The write-off queue. Write-offs are raised from Collections; a second person holding
 * ('write-offs', 'approve') posts them here (Dr Bad debt / Cr Receivable).
 */
export default function WriteOffsPage() {
  const router = useRouter();
  const crud = useCrudList(WRITE_OFFS_CONFIG, writeOffCrudApi);
  const { columns } = useWriteOffTableConfig();

  const [confirm, setConfirm] = useState(null);
  const [reverse, setReverse] = useState(null);
  const [busy, setBusy] = useState(false);

  const { data: lookupRes } = useQuery({
    queryKey: ['write-offs-me', crud.company],
    enabled: Boolean(crud.company),
    staleTime: 60_000,
    queryFn: () =>
      writeOffCrudApi.getLookups(crud.company).catch(() => null),
  });
  const me = lookupRes?.data?.employee_id ?? null;

  const act = useCallback(
    async (row, path, body) => {
      setBusy(true);
      try {
        const res = await writeOffCrudApi.postAction(row.id, path, body);
        showToast(res?.message || 'Done', 'success');
        setConfirm(null);
        setReverse(null);
        await crud.reload();
      } catch (err) {
        showToast(err?.message || 'Action failed', 'danger');
      } finally {
        setBusy(false);
      }
    },
    [crud]
  );

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'Customer',
        visible: () => true,
        onClick: (row) =>
          router.push(
            `/sales-management/collections?company=${crud.company}&customer=${row.customer}`
          ),
      },
      LIST_ACTIONS.HISTORY,
      {
        key: 'cancel',
        label: 'Cancel',
        visible: (row) => row.status === 'DRAFT' && Boolean(crud.can?.cancel),
        onClick: (row) => setConfirm({ row, path: 'cancel' }),
      },
      {
        key: 'reverse',
        label: 'Reverse',
        visible: (row) => row.status === 'POSTED' && Boolean(crud.can?.reverse),
        onClick: (row) => setReverse(row),
      },
      {
        key: 'approve',
        label: 'Post',
        visible: (row) =>
          row.status === 'DRAFT' &&
          Boolean(crud.can?.approve) &&
          row.created_by_id !== me,
        onClick: (row) => setConfirm({ row, path: 'post' }),
      },
    ],
    [crud.can, crud.company, me, router]
  );

  return (
    <>
      <CrudListPage
        config={WRITE_OFFS_CONFIG}
        crud={crud}
        columns={columns}
        actions={actions}
      />

      <ActionConfirmModal
        show={Boolean(confirm)}
        onHide={() => !busy && setConfirm(null)}
        onConfirm={() => act(confirm.row, confirm.path)}
        submitting={busy}
        actionName={
          confirm?.path === 'post' ? 'Post Write-off' : 'Cancel Write-off'
        }
        variant={confirm?.path === 'post' ? 'success' : 'danger'}
        icon={
          confirm?.path === 'post'
            ? 'solar:check-circle-broken'
            : 'solar:close-circle-broken'
        }
        itemName={confirm?.row?.document_no}
        message={
          confirm?.path === 'post'
            ? `Write off ${money(confirm?.row?.amount)} of ${confirm?.row?.target_reference}? Bad debt is charged and the receivable is reduced.`
            : 'Drop this draft write-off?'
        }
      />
      <ReasonModal
        show={Boolean(reverse)}
        onHide={() => setReverse(null)}
        title="Reverse Write-off"
        submitLabel="Reverse"
        message="The write-off voucher is undone and the item is open again."
        onSubmit={({ reason: text }) => act(reverse, 'reverse', { reason: text })}
      />
    </>
  );
}
