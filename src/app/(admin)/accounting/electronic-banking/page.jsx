'use client';

import React, { useCallback, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CrudListPage, showToast, useCrudList } from '@/core';
import LifecycleActionModal from '@/components/modals/LifecycleActionModal';
import { eftApi } from './utils/eftApi';
import { ELECTRONIC_BANKING_CONFIG } from './config/module.config';
import { useTableConfig } from './hooks/useTableConfig';
import EFTGenerateModal from './modals/EFTGenerateModal';
import EFTDetailModal from './modals/EFTDetailModal';

const EFT_LIFECYCLE_MODAL_PROPS = {
  resolveTitle: (act) => `${act.label} · ${act.inst.file_ref || 'EFT file'}`,
  cancelLabel: 'Cancel',
  cancelVariant: 'outline-secondary',
  submitIcon: null,
  errorDisplay: 'toast',
  resolveSubmitVariant: (act) => (act.key === 'reject' ? 'danger' : 'primary'),
  resolveFields: (act) =>
    act.needs === 'reason'
      ? [{ name: 'value', label: 'Reason', type: 'textarea', rows: 3, required: true }]
      : [
          {
            name: 'value',
            label: 'Settlement reference',
            type: 'text',
            placeholder: 'Bank settlement ref',
          },
        ],
  onSubmit: async (act, values) => {
    if (act.key === 'acknowledge') {
      await eftApi.acknowledge(act.inst.id, values.value);
    } else if (act.key === 'settle') {
      await eftApi.settle(act.inst.id, values.value);
    } else if (act.key === 'reject') {
      await eftApi.reject(act.inst.id, values.value);
    }
  },
};

export default function ElectronicBankingPage() {
  const queryClient = useQueryClient();
  const crud = useCrudList(ELECTRONIC_BANKING_CONFIG, eftApi);

  const [detailId, setDetailId] = useState(null);
  const [action, setAction] = useState(null);
  const [busy, setBusy] = useState(false);

  const { data: staticUtils } = useQuery({
    queryKey: ['eft-static-utils'],
    staleTime: 5 * 60 * 1000,
    queryFn: () => eftApi.getUtils({ static: 'true' }),
  });

  const runAction = useCallback(
    async (inst, act) => {
      if (act.needs) {
        setAction({ ...act, inst });
        return;
      }
      setBusy(true);
      try {
        if (act.key === 'transmit') {
          await eftApi.transmit(inst.id);
          showToast('EFT instruction transmitted.', 'success');
          queryClient.invalidateQueries({ queryKey: ['eft-detail', inst.id] });
          crud.refetch();
        }
      } catch (err) {
        showToast(err?.message || 'Action failed.', 'danger');
      } finally {
        setBusy(false);
      }
    },
    [crud, queryClient]
  );

  const { columns, actions } = useTableConfig({
    canUpdate: Boolean(crud.can?.update),
    canReject: Boolean(crud.can?.reject),
    canAuditView: Boolean(crud.can?.auditView),
    onView: (id) => setDetailId(id),
    onAction: runAction,
    onHistory: (row) => crud.onRowHistory?.(row),
    busy,
  });

  return (
    <CrudListPage
      config={ELECTRONIC_BANKING_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      canCreate={Boolean(crud.can?.generate)}
      createLabel="Generate EFT File"
      CreateModal={EFTGenerateModal}
      createModalProps={{
        companyId: crud.company,
        channels: staticUtils?.channels || [],
        formats: staticUtils?.format || [],
      }}
      onView={(row) => setDetailId(row?.id || row)}
    >
      <EFTDetailModal eftId={detailId} onHide={() => setDetailId(null)} />

      <LifecycleActionModal
        action={action}
        onHide={() => setAction(null)}
        onDone={() => {
          setAction(null);
          crud.refetch();
        }}
        showAlert={(msg, type) => showToast(msg, type)}
        {...EFT_LIFECYCLE_MODAL_PROPS}
      />
    </CrudListPage>
  );
}
