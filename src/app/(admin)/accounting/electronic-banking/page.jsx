'use client';

import { Suspense, useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CrudListPage, WorkflowActionModal, showToast, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { eftApi } from './utils/eftApi';
import { ELECTRONIC_BANKING_CONFIG } from './config/module.config';
import { EFT_GENERATE_FORM_CONFIG } from './config/form.config';
import { EFT_DETAIL_CONFIG } from './config/detail.config';
import { useTableConfig } from './hooks/useTableConfig';

function ElectronicBankingContent() {
  const queryClient = useQueryClient();
  const crud = useCrudList(ELECTRONIC_BANKING_CONFIG, eftApi);

  const [action, setAction] = useState(null);
  const [busy, setBusy] = useState(false);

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
          queryClient.invalidateQueries({
            queryKey: [ELECTRONIC_BANKING_CONFIG.queryKey, 'view-detail', inst.id],
          });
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

  const handleWorkflowSubmit = useCallback(
    async (values) => {
      if (!action?.inst?.id) return;
      setBusy(true);
      try {
        if (action.key === 'acknowledge') {
          await eftApi.acknowledge(action.inst.id, values.value || '');
        } else if (action.key === 'settle') {
          await eftApi.settle(action.inst.id, values.value || '');
        } else if (action.key === 'reject') {
          await eftApi.reject(action.inst.id, values.reason || '');
        }
        showToast(`${action.label} completed.`, 'success');
        queryClient.invalidateQueries({
          queryKey: [ELECTRONIC_BANKING_CONFIG.queryKey, 'view-detail', action.inst.id],
        });
        setAction(null);
        crud.refetch();
      } catch (err) {
        showToast(err?.message || `${action.label} failed.`, 'danger');
        throw err;
      } finally {
        setBusy(false);
      }
    },
    [action, crud, queryClient]
  );

  const { columns, actions } = useTableConfig({
    canUpdate: Boolean(crud.can?.update),
    canReject: Boolean(crud.can?.reject),
    canAuditView: Boolean(crud.can?.auditView),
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
      isNavigation={false}
      formConfig={EFT_GENERATE_FORM_CONFIG}
      detailConfig={EFT_DETAIL_CONFIG}
      canCreate={Boolean(crud.can?.generate)}
      createLabel="Generate EFT File"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load EFT Instructions.',
      }}
    >
      <WorkflowActionModal
        show={Boolean(action)}
        onHide={() => setAction(null)}
        title={action ? `${action.label} · ${action.inst?.file_ref || 'EFT file'}` : 'Confirm'}
        icon={action?.icon}
        variant={action?.variant || 'primary'}
        submitLabel={action?.label || 'Confirm'}
        irreversible={action?.key === 'reject'}
        requiresReason={action?.needs === 'reason'}
        reasonLabel="Rejection Reason"
        reasonPlaceholder="Explain why this EFT instruction is being rejected..."
        promptFields={
          action?.needs === 'ref'
            ? [
                {
                  name: 'value',
                  type: 'text',
                  label: 'Settlement Reference',
                  placeholder: 'Bank settlement ref',
                  col: 12,
                },
              ]
            : []
        }
        submitting={busy}
        onSubmit={handleWorkflowSubmit}
      />
    </CrudListPage>
  );
}

export default function ElectronicBankingPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Accounting"
          title="Electronic Banking"
          message="Loading EFT instructions…"
        />
      }
    >
      <ElectronicBankingContent />
    </Suspense>
  );
}
