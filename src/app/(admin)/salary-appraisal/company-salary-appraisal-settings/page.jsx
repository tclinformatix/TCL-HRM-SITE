'use client';

import { useCrudList, CrudListPage } from '@/core';
import { COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG } from './config/module.config';
import { formConfig } from './config/form.config';
import { companySalaryAppraisalSettingsApi } from './utils/companySalaryAppraisalSettingsApi';
import { useCompanySalaryAppraisalSettingsTableConfig } from './hooks/useCompanySalaryAppraisalSettingsTableConfig';

export default function CompanySalaryAppraisalSettingsPage() {
  const crud = useCrudList(
    COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG,
    companySalaryAppraisalSettingsApi
  );

  const { columns, actions } = useCompanySalaryAppraisalSettingsTableConfig();

  return (
    <CrudListPage
      config={COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      formConfig={formConfig}
    />
  );
}

