'use client';

import { useMemo } from 'react';
import { CrudConfigPage } from '@/core';
import { PROCUREMENT_ACCOUNTING_CONFIG } from '@/app/(admin)/procurement-management/procurement-accounting-config/config/module.config';
import { PROCUREMENT_ACCOUNTING_FORM_CONFIG } from '@/app/(admin)/procurement-management/procurement-accounting-config/config/form.config';
import { procurementAccountingConfigApi } from '@/app/(admin)/procurement-management/procurement-accounting-config/utils/procurementAccountingConfigApi';
import ProcurementSubledgerBanner from '@/app/(admin)/procurement-management/procurement-accounting-config/components/ProcurementSubledgerBanner';

/**
 * Company-scoped Procurement Accounting Config embedded in the Module-GL step.
 * Uses the unified Arch F `CrudConfigPage` engine in `embedded` mode.
 */
export default function ProcurementConfigPanel({ uiPermissions = {}, companyId, onChanged }) {
  const can = useMemo(
    () => ({
      view: uiPermissions.canView !== false,
      create: Boolean(uiPermissions.canCreate),
      update: Boolean(uiPermissions.canUpdate),
      auditView: Boolean(uiPermissions.canAuditView),
      auditViewModel: Boolean(uiPermissions.canAuditViewModel),
    }),
    [uiPermissions]
  );

  return (
    <div className="p-3">
      <CrudConfigPage
        embedded={true}
        companyId={companyId}
        can={can}
        config={PROCUREMENT_ACCOUNTING_CONFIG}
        api={procurementAccountingConfigApi}
        formConfig={PROCUREMENT_ACCOUNTING_FORM_CONFIG}
        setupTitle="Procurement Accounting Configuration Setup"
        treat400AsEmpty={true}
        blockSaveOnSentinel={true}
        saveSuccessMessage="Procurement accounting configuration saved successfully."
        beforeFields={({ record }) => <ProcurementSubledgerBanner record={record} />}
        onSaveSuccess={onChanged}
      />
    </div>
  );
}
