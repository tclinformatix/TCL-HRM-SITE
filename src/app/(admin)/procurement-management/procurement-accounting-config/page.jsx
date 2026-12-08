'use client';

import { CrudConfigPage } from '@/core';
import { PROCUREMENT_ACCOUNTING_CONFIG } from './config/module.config';
import { PROCUREMENT_ACCOUNTING_FORM_CONFIG } from './config/form.config';
import { procurementAccountingConfigApi } from './utils/procurementAccountingConfigApi';
import ProcurementSubledgerBanner from './components/ProcurementSubledgerBanner';

export default function ProcurementAccountingConfigPage() {
  return (
    <CrudConfigPage
      config={PROCUREMENT_ACCOUNTING_CONFIG}
      api={procurementAccountingConfigApi}
      formConfig={PROCUREMENT_ACCOUNTING_FORM_CONFIG}
      setupTitle="Procurement Accounting Configuration Setup"
      treat400AsEmpty={true}
      blockSaveOnSentinel={true}
      sentinelBlockMessage="Company Accounting Configuration must be created before saving procurement accounts."
      sentinelAlert={({ companyId }) => ({
        variant: 'warning',
        message:
          'No Accounting Configuration Found: This company has no base Accounting Configuration yet (accounts cannot be mapped). Configure it under Accounting Configuration before saving Procurement Accounting settings.',
        actionLabel: 'Open Accounting Configuration',
        actionHref: `/accounting/accounting-configuration${companyId ? `?company=${encodeURIComponent(companyId)}` : ''}`,
      })}
      saveSuccessMessage="Procurement accounting configuration saved successfully."
      beforeFields={({ record }) => <ProcurementSubledgerBanner record={record} />}
    />
  );
}
