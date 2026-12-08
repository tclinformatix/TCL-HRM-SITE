'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  AppBadge,
  AppButton,
  BackButton,
  CrudConfigPage,
  HistoryViewModal,
  guideAnchor,
  useModal,
} from '@/core';
import PayrollReadinessBanner from './components/PayrollReadinessBanner';
import ComponentAccountMapTab from './components/ComponentAccountMapTab';
import { usePayrollComponentCoverage } from './hooks/usePayrollComponentCoverage';
import { payrollAccountingConfigApi } from './utils/payrollAccountingConfigApi';
import { payrollComponentMapApi } from './utils/payrollMapApi';
import { PAYROLL_ACCOUNTING_CONFIG } from './config/module.config';
import { buildPayrollAccountingFormConfig } from './config/form.config';

function PayrollReadinessSlot({ companyId, selectedCompany, record, statusData }) {
  const coverage = usePayrollComponentCoverage({
    erpCompanyId: companyId,
    hrmCompanyId: selectedCompany?.reference_id || '',
    config: record,
  });

  return (
    <div {...guideAnchor('payroll-accounting.readiness')}>
      <PayrollReadinessBanner statusInfo={statusData} coverage={coverage} />
    </div>
  );
}

function PayrollUnmappedBadge({ companyId, selectedCompany, record }) {
  const coverage = usePayrollComponentCoverage({
    erpCompanyId: companyId,
    hrmCompanyId: selectedCompany?.reference_id || '',
    config: record,
  });

  if (!coverage.unmappedCount) return null;
  return (
    <AppBadge variant="warning" size="sm" pill className="ms-1 font-monospace">
      {coverage.unmappedCount}
    </AppBadge>
  );
}

function PayrollComponentMapPane({ companyId, selectedCompany, lookups, record, can, canSave }) {
  const mapHistoryModal = useModal();

  const accountOptions = useMemo(
    () =>
      (lookups?.accounts || []).map((a) => ({
        value: a.id,
        label: `${a.code} — ${a.name}`,
      })),
    [lookups?.accounts]
  );

  return (
    <div {...guideAnchor('payroll-accounting.component-map')}>
      {can?.auditViewModel && (
        <div className="d-flex justify-content-end mb-2">
          <AppButton
            variant="outline-secondary"
            size="sm"
            icon="solar:history-broken"
            onClick={mapHistoryModal.show}
          >
            Mapping History
          </AppButton>
        </div>
      )}

      <ComponentAccountMapTab
        companyId={companyId}
        hrmCompanyId={selectedCompany?.reference_id || ''}
        accountOptions={accountOptions}
        config={record}
        canUpdate={canSave}
      />

      {can?.auditViewModel && (
        <HistoryViewModal
          show={mapHistoryModal.open}
          onHide={mapHistoryModal.hide}
          fetchData={payrollComponentMapApi.getModelHistory}
          modelName="Payroll Component Account Mapping"
        />
      )}
    </div>
  );
}

export default function PayrollAccountingConfigPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const extraTabs = useMemo(
    () =>
      ({ companyId, selectedCompany, record }) => [
        {
          key: 'components',
          label: 'Component Map',
          icon: 'solar:layers-minimalistic-broken',
          badge: (
            <PayrollUnmappedBadge
              companyId={companyId}
              selectedCompany={selectedCompany}
              record={record}
            />
          ),
          component: PayrollComponentMapPane,
        },
      ],
    []
  );

  return (
    <CrudConfigPage
      config={PAYROLL_ACCOUNTING_CONFIG}
      api={payrollAccountingConfigApi}
      formConfig={buildPayrollAccountingFormConfig}
      companyParamKey="company"
      setupTitle="Account & Journal Defaults"
      defaultTabKey="defaults"
      defaultTabLabel="Account & Journal Defaults"
      defaultTabIcon="solar:settings-broken"
      extraTabs={extraTabs}
      saveSuccessMessage="Payroll accounting configuration saved successfully."
      selectCompanyMessage="Select a company above to view or configure payroll accounting defaults."
      titleActions={({ companyId }) => (
        <BackButton
          onClick={() =>
            router.push(
              `/accounting/accounting-configuration${companyId ? `?company=${companyId}` : ''}`
            )
          }
          text="Back to Accounting Setup"
        />
      )}
      companyBarExtra={
        <div className="text-muted fs-13">
          Configure default journals, expense accounts, liability accounts, and per-component
          overrides used when posting payroll runs to the ledger.
        </div>
      }
      sentinelAlert={({ companyId }) => ({
        variant: 'warning',
        message:
          'Chart of Accounts is not initialized for this company yet. Create accounts before selecting default GL mappings.',
        actionLabel: 'Open Chart of Accounts',
        actionHref: `/accounting/chart-of-accounts?company=${companyId}`,
      })}
      beforeCard={({ companyId, selectedCompany, record, statusData }) => (
        <PayrollReadinessSlot
          companyId={companyId}
          selectedCompany={selectedCompany}
          record={record}
          statusData={statusData}
        />
      )}
      onSaveSuccess={({ companyId }) => {
        if (companyId) {
          queryClient.invalidateQueries({
            queryKey: ['payroll-component-coverage', companyId],
          });
        }
      }}
    />
  );
}
