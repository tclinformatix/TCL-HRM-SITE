'use client';

import { useCrudList, CrudListPage } from '@/core';
import { COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG } from './config/module.config';
import { companySalaryAppraisalSettingsApi } from './utils/companySalaryAppraisalSettingsApi';
import { useCompanySalaryAppraisalSettingsTableConfig } from './hooks/useCompanySalaryAppraisalSettingsTableConfig';
import CreateSalaryAppraisalSettingsModal from './modals/CreateSalaryAppraisalSettingsModal';
import EditSalaryAppraisalSettingsModal from './modals/EditSalaryAppraisalSettingsModal';

export default function CompanySalaryAppraisalSettingsPage() {
  const crud = useCrudList(
    COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG,
    companySalaryAppraisalSettingsApi
  );

  const { columns } = useCompanySalaryAppraisalSettingsTableConfig();

  return (
    <CrudListPage
      config={COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={CreateSalaryAppraisalSettingsModal}
      EditModal={EditSalaryAppraisalSettingsModal}
    />
  );
}

