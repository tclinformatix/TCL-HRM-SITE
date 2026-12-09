'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Col } from 'react-bootstrap';
import {
  AppButton,
  CrudWorkbenchPage,
  FEATURE_KEYS,
  HistoryViewModal,
  KpiStrip,
  PERMISSIONS,
  RecordHistoryModal,
  WorkflowActionModal,
  guideAnchor,
  showToast,
  useModal,
  useWorkbenchScope,
} from '@/core';
import CustomerPicker from '@/components/form/CustomerPicker';
import LoadingComponent from '@/components/ui/LoadingComponent';
import {
  creditSources,
  money,
  sumOf,
} from '@/components/sales/salesHelpers';
import {
  collectionsO2cApi,
  withholdingCertificateCrudApi,
  writeOffCrudApi,
} from '../_shared/salesO2cApi';
import { COLLECTIONS_CONFIG } from './config/module.config';
import CollectionsWorkspace from './components/CollectionsWorkspace';
import AllocateModal from './modals/AllocateModal';
import AutoMatchModal from './modals/AutoMatchModal';
import CertificateModal from './modals/CertificateModal';
import WriteOffModal from './modals/WriteOffModal';

const COLLECTIONS_FEATURES = {
  [FEATURE_KEYS.WRITE_OFFS]: [
    PERMISSIONS.VIEW,
    PERMISSIONS.CREATE,
    PERMISSIONS.APPROVE,
    PERMISSIONS.REVERSE,
    PERMISSIONS.CANCEL,
    PERMISSIONS.AUDIT_VIEW,
  ],
};

const COLLECTIONS_COMPANY_SCOPE = {
  utilsApi: () => collectionsO2cApi.getUtils({ static: 'true' }),
  urlKey: 'company',
  autoSelectFirst: true,
  syncUrl: true,
  clearParamsOnChange: ['customer'],
};

function useCustomerCollectionsData(companyId, customer) {
  return useQuery({
    queryKey: ['sales-collections-customer', companyId, customer],
    queryFn: async () => {
      const [res, certs, offs] = await Promise.all([
        collectionsO2cApi.getCustomerState(customer),
        withholdingCertificateCrudApi.get({
          company: companyId,
          customer,
          page_size: 50,
        }),
        writeOffCrudApi
          .get({ company: companyId, customer, page_size: 50 })
          .catch(() => null),
      ]);
      return {
        state: res?.data || null,
        certificates: certs?.results || [],
        writeOffs: offs?.results || [],
      };
    },
    enabled: Boolean(companyId && customer),
  });
}

function CollectionsToolbarActions({ customer, onOpenCert, onOpenAutoMatch }) {
  const { companyId, can } = useWorkbenchScope();
  const { data } = useCustomerCollectionsData(companyId, customer);

  const items = data?.state?.open_items || [];
  const credits = creditSources(
    data?.state?.credits || [],
    data?.state?.note_credits || []
  );

  if (!customer) return null;

  return (
    <>
      {can?.certificate && (
        <AppButton
          variant="soft-info"
          size="sm"
          icon="solar:document-add-broken"
          disabled={!items.length}
          onClick={onOpenCert}
        >
          VDS / AIT Certificate
        </AppButton>
      )}
      {can?.allocate && (
        <AppButton
          variant="soft-primary"
          size="sm"
          icon="solar:magic-stick-3-broken"
          disabled={!items.length || !credits.length}
          onClick={onOpenAutoMatch}
        >
          Auto-match
        </AppButton>
      )}
    </>
  );
}

function CollectionsCanvas({
  customer,
  autoModal,
  certModal,
}) {
  const queryClient = useQueryClient();
  const { companyId, can, canByFeature } = useWorkbenchScope();
  const canWriteOff = canByFeature?.[FEATURE_KEYS.WRITE_OFFS] || {};

  const [tab, setTab] = useState('items');
  const [allocateFor, setAllocateFor] = useState(null);
  const [writeOffFor, setWriteOffFor] = useState(null);
  const [undo, setUndo] = useState(null);
  const [reverseCert, setReverseCert] = useState(null);
  const [reverseWriteOff, setReverseWriteOff] = useState(null);
  const [recordHistory, setRecordHistory] = useState(null);
  const [modelHistory, setModelHistory] = useState(null);

  const queryKey = useMemo(
    () => ['sales-collections-customer', companyId, customer],
    [companyId, customer]
  );

  const { data, isLoading, refetch } = useCustomerCollectionsData(
    companyId,
    customer
  );

  const { data: currentEmployeeId = null } = useQuery({
    queryKey: ['sales-writeoff-employee', companyId],
    queryFn: async () => {
      const r = await writeOffCrudApi.getLookups(companyId);
      return r?.data?.employee_id ?? null;
    },
    enabled: Boolean(companyId),
  });

  const refreshWith = useCallback(
    (nextState) => {
      if (nextState?.open_items) {
        queryClient.setQueryData(queryKey, (prev) => ({
          state: nextState,
          certificates: prev?.certificates || [],
          writeOffs: prev?.writeOffs || [],
        }));
      } else {
        refetch();
      }
    },
    [queryClient, queryKey, refetch]
  );

  const writeOffAction = useCallback(
    async (w, path, body) => {
      try {
        const res = await writeOffCrudApi.postAction(w.id, path, body);
        showToast(res?.message || 'Done', 'success');
        await refetch();
      } catch (err) {
        showToast(err?.message || 'Action failed', 'danger');
        throw err;
      }
    },
    [refetch]
  );

  const handleCancelCert = useCallback(
    async (c) => {
      try {
        await withholdingCertificateCrudApi.postAction(c.id, 'cancel');
        showToast('Certificate cancelled', 'success');
        await refetch();
      } catch (err) {
        showToast(err?.message || 'Failed to cancel certificate', 'danger');
      }
    },
    [refetch]
  );

  const handlePostCert = useCallback(
    async (c) => {
      try {
        await withholdingCertificateCrudApi.postCertificate(c.id);
        showToast('Certificate posted', 'success');
        await refetch();
      } catch (err) {
        showToast(err?.message || 'Failed to post certificate', 'danger');
      }
    },
    [refetch]
  );

  if (!customer) {
    return (
      <Alert variant="info" className="fs-13 mt-3">
        Choose a customer to see what they owe and what they have paid.
      </Alert>
    );
  }

  const state = data?.state || null;
  const certificates = data?.certificates || [];
  const writeOffs = data?.writeOffs || [];

  if (isLoading && !state) {
    return (
      <LoadingComponent
        subName="Sales Management"
        title="Collections"
        message="Loading..."
      />
    );
  }

  if (!state) return null;

  const canPostCert = Boolean(
    can?.postCertificate || can?.['post-certificate']
  );
  const canReverseCert = Boolean(
    can?.reverseCertificate || can?.['reverse-certificate']
  );
  const canCancelCert = Boolean(
    can?.cancelCertificate || can?.['cancel-certificate']
  );

  const items = state.open_items || [];
  const receipts = state.credits || [];
  const noteCredits = state.note_credits || [];
  const settlements = state.settlements || [];
  const credits = creditSources(receipts, noteCredits);
  const overdue = items.filter((i) => i.overdue_days > 0);

  const kpiItems = [
    {
      key: 'open',
      label: 'Open Items',
      value: money(sumOf(items, 'open')),
      icon: 'solar:bill-list-broken',
      variant: 'primary',
      sub: `${items.length} item(s)`,
    },
    {
      key: 'overdue',
      label: 'Overdue',
      value: money(sumOf(overdue, 'open')),
      icon: 'solar:alarm-broken',
      variant: overdue.length ? 'danger' : 'success',
      sub: `${overdue.length} item(s)`,
    },
    {
      key: 'credits',
      label: 'Unmatched Credits',
      value: money(sumOf(credits, 'free')),
      icon: 'solar:wallet-money-broken',
      variant: 'info',
      sub: `${receipts.length} receipt(s) · ${noteCredits.length} credit note(s)`,
    },
    {
      key: 'certificates',
      label: 'Certificates',
      value: certificates.filter((c) => c.status === 'POSTED').length,
      icon: 'solar:document-text-broken',
      variant: 'secondary',
    },
  ];

  return (
    <>
      <div className="my-3" {...guideAnchor('collections.stats')}>
        <KpiStrip items={kpiItems} />
      </div>

      <CollectionsWorkspace
        tab={tab}
        onTabChange={setTab}
        items={items}
        receipts={receipts}
        noteCredits={noteCredits}
        credits={credits}
        settlements={settlements}
        certificates={certificates}
        writeOffs={writeOffs}
        can={can}
        canWriteOff={canWriteOff}
        canPostCert={canPostCert}
        canCancelCert={canCancelCert}
        canReverseCert={canReverseCert}
        currentEmployeeId={currentEmployeeId}
        onAllocate={setAllocateFor}
        onWriteOff={setWriteOffFor}
        onUnallocate={setUndo}
        onCancelCert={handleCancelCert}
        onPostCert={handlePostCert}
        onReverseCert={setReverseCert}
        onWriteOffAction={writeOffAction}
        onReverseWriteOff={setReverseWriteOff}
        onRecordHistory={setRecordHistory}
        onModelHistory={setModelHistory}
      />

      <AllocateModal
        show={Boolean(allocateFor)}
        onHide={() => setAllocateFor(null)}
        customer={customer}
        items={items}
        credits={credits}
        initialItem={allocateFor}
        onDone={(nextData) => {
          setAllocateFor(null);
          refreshWith(nextData);
        }}
      />

      <AutoMatchModal
        show={autoModal.open}
        onHide={autoModal.hide}
        customer={customer}
        onDone={(nextData) => {
          autoModal.hide();
          refreshWith(nextData);
        }}
      />

      <CertificateModal
        show={certModal.open}
        onHide={certModal.hide}
        company={companyId}
        customer={customer}
        items={items.filter((i) => i.currency === items[0]?.currency)}
        canPost={canPostCert}
        onDone={() => {
          certModal.hide();
          refetch();
        }}
      />

      <WriteOffModal
        show={Boolean(writeOffFor)}
        onHide={() => setWriteOffFor(null)}
        company={companyId}
        customer={customer}
        item={writeOffFor}
        onDone={() => {
          setWriteOffFor(null);
          setTab('write-offs');
          refetch();
        }}
      />

      <WorkflowActionModal
        show={Boolean(undo)}
        onHide={() => setUndo(null)}
        title="Unallocate"
        submitLabel="Unallocate"
        variant="danger"
        requiresReason
        reasonRequired={false}
        message={
          undo
            ? `Take ${money(undo.amount)} of ${undo.reference} off ${undo.target}? Any settlement voucher is reversed.`
            : ''
        }
        onSubmit={async ({ reason }) => {
          const res = await collectionsO2cApi.unallocate(undo.id, reason);
          showToast(res?.message || 'Undone', 'success');
          setUndo(null);
          refreshWith(res?.data);
        }}
      />

      <WorkflowActionModal
        show={Boolean(reverseWriteOff)}
        onHide={() => setReverseWriteOff(null)}
        title="Reverse Write-off"
        submitLabel="Reverse"
        variant="danger"
        requiresReason
        reasonRequired
        message="The write-off voucher is undone and the item is open again."
        onSubmit={async ({ reason }) => {
          await writeOffAction(reverseWriteOff, 'reverse', { reason });
          setReverseWriteOff(null);
        }}
      />

      <WorkflowActionModal
        show={Boolean(reverseCert)}
        onHide={() => setReverseCert(null)}
        title="Reverse Certificate"
        submitLabel="Reverse"
        variant="danger"
        requiresReason
        reasonRequired
        message="The certificate voucher is undone and the invoices it settled are open again."
        onSubmit={async ({ reason }) => {
          await withholdingCertificateCrudApi.postAction(
            reverseCert.id,
            'reverse',
            { reason }
          );
          showToast('Certificate reversed', 'success');
          setReverseCert(null);
          await refetch();
        }}
      />

      <RecordHistoryModal
        show={Boolean(recordHistory)}
        onHide={() => setRecordHistory(null)}
        fetchData={recordHistory?.fetch}
        modelName={recordHistory?.name}
      />

      <HistoryViewModal
        show={Boolean(modelHistory)}
        onHide={() => setModelHistory(null)}
        fetchData={modelHistory}
      />
    </>
  );
}

export default function CollectionsPage() {
  const searchParams = useSearchParams();
  const customer = searchParams.get('customer') || '';
  const autoModal = useModal();
  const certModal = useModal();

  return (
    <CrudWorkbenchPage
      config={COLLECTIONS_CONFIG}
      features={COLLECTIONS_FEATURES}
      companyScope={COLLECTIONS_COMPANY_SCOPE}
      filters={({ companyId, patchUrl }) => (
        <Col
          xs={12}
          sm={6}
          md={5}
          lg={4}
          {...guideAnchor('collections.filters.customer')}
        >
          {companyId && (
            <CustomerPicker
              companyId={companyId}
              value={customer}
              onChange={(value) => patchUrl({ customer: value || '' })}
            />
          )}
        </Col>
      )}
      toolbarActions={
        <CollectionsToolbarActions
          customer={customer}
          onOpenCert={certModal.show}
          onOpenAutoMatch={autoModal.show}
        />
      }
    >
      <CollectionsCanvas
        customer={customer}
        autoModal={autoModal}
        certModal={certModal}
      />
    </CrudWorkbenchPage>
  );
}
