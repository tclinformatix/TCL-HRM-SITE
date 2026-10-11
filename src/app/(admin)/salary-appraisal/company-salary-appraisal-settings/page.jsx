'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';

import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import SmartTableSection from '@/components/table/SmartTableSection';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import { useModal } from '@/hooks/useModalView';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import useCrudList from '@/hooks/useCrudList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import { showToast } from '@/utils/toast';

import { COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG } from './config/module.config';
import { companySalaryAppraisalSettingsApi } from './utils/companySalaryAppraisalSettingsApi';
import { useCompanySalaryAppraisalSettingsTableConfig } from './hooks/useCompanySalaryAppraisalSettingsTableConfig';
import CreateCompanySalaryAppraisalSettingModal from './modals/CreateCompanySalaryAppraisalSettingModal';

export default function CompanySalaryAppraisalSettingsPage() {
  const router = useRouter();

  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG
  );

  // 2. Standardized CRUD Listing Engine (TanStack Query, URL sync, Company caching)
  const crud = useCrudList(
    COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG,
    companySalaryAppraisalSettingsApi
  );

  // 3. Modals & Actions
  const createModal = useModal();
  const [submitting, setSubmitting] = useState(false);

  const recordActions = useRecordActions({
    modelName: COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG.modelName,
    basePath: COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG.basePath,
    selectedCompany: crud.company,
    urlCompanyKey: 'company_id',
    deleteApiFn: companySalaryAppraisalSettingsApi.delete,
    historyApiFn: companySalaryAppraisalSettingsApi.getHistory,
    modelHistoryApiFn: companySalaryAppraisalSettingsApi.getModelHistory,
    recordLabel: (row) => row?.company_name || `Setting #${row?.id}`,
    onDeleteSuccess: crud.refetch,
  });

  const handleView = (row) => {
    if (!row?.id) return;
    router.push(`${COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG.basePath}/${row.id}`);
  };

  const { columns, actions } = useCompanySalaryAppraisalSettingsTableConfig({
    can,
    onView: handleView,
    onHistory: recordActions.recordHistoryModal.show,
  });

  const handleCreate = async (payload) => {
    setSubmitting(true);
    try {
      const res = await companySalaryAppraisalSettingsApi.create(payload);
      showToast('Salary appraisal setting created successfully.', 'success');
      createModal.hide();
      const newId = res?.id || res?.data?.id || res?.pk;
      if (newId) {
        router.push(`${COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG.basePath}/${newId}`);
      } else {
        crud.refetch();
      }
    } catch (err) {
      showToast(err.message || 'Failed to create salary appraisal setting.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModuleGuard
      config={COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG}
      can={can}
      loading={permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG.title} />

      <Row>
        <Col xl={12}>
          {/* Declarative Filter Bar */}
          <CrudFilterBar
            {...crud.filterProps}
            canCreate={can.create}
            canAuditViewModel={can.auditViewModel}
            onCreateClick={createModal.show}
            onOpenHistory={recordActions.modelHistoryModal.show}
          />

          {/* Smart Table with TanStack Query caching */}
          <SmartTableSection
            title="Salary Appraisal Settings"
            titleIcon="solar:settings-minimalistic-broken"
            columns={columns}
            actions={actions}
            can={can}
            onRowClick={handleView}
            rowClassName="entity-list-row cursor-pointer"
            emptyText="No salary appraisal settings found."
            {...crud.tableProps}
          />
        </Col>
      </Row>

      {/* Standardized Create Modal */}
      <CreateCompanySalaryAppraisalSettingModal
        show={createModal.open}
        onHide={createModal.hide}
        companies={crud.companies}
        preselectedCompany={crud.company}
        onSubmit={handleCreate}
        submitting={submitting}
      />

      {/* Global Record History & Model History Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
}
