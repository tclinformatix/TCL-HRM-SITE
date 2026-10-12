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
import useCurrentEmployee from '@/hooks/useCurrentEmployee';
import useCrudList from '@/hooks/useCrudList';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import { showToast } from '@/utils/toast';

import { EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG } from './config/module.config';
import { employeeSalaryIncrementRequestApi } from './utils/employeeSalaryIncrementRequestApi';
import { useEmployeeSalaryIncrementRequestTableConfig } from './hooks/useEmployeeSalaryIncrementRequestTableConfig';
import CreateSalaryIncrementRequestModal from './modals/CreateSalaryIncrementRequestModal';

export default function EmployeeSalaryIncrementRequestPage() {
  const router = useRouter();

  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG
  );

  // 2. Authenticated Employee Profile & Company Context
  const { companyId } = useCurrentEmployee();

  // 3. Universal CRUD List Engine (Self-service module: requireCompany: false)
  const crud = useCrudList(
    EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG,
    employeeSalaryIncrementRequestApi,
    {
      requireCompany: false,
    }
  );

  // 4. Modals & Actions
  const createModal = useModal();
  const [submitting, setSubmitting] = useState(false);

  const recordActions = useRecordActions({
    modelName: EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.modelName,
    basePath: EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.basePath,
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    historyApiFn: employeeSalaryIncrementRequestApi.getHistory,
    modelHistoryApiFn: employeeSalaryIncrementRequestApi.getModelHistory,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name
        ? `${row.employee_details.employee_full_name} (#${row.id})`
        : `Request #${row?.id}`,
  });

  const handleView = (row) => {
    if (!row?.id) return;
    router.push(`${EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.basePath}/${row.id}`);
  };

  const { columns, actions } = useEmployeeSalaryIncrementRequestTableConfig({
    can,
    onView: handleView,
    onHistory: recordActions.recordHistoryModal.show,
  });

  const handleCreate = async (payload) => {
    setSubmitting(true);
    try {
      const res = await employeeSalaryIncrementRequestApi.create(payload);
      showToast('Salary increment request created successfully.', 'success');
      createModal.hide();
      const newId = res?.id || res?.data?.id || res?.pk;
      if (newId) {
        router.push(`${EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.basePath}/${newId}`);
      } else {
        crud.refetch();
      }
    } catch (err) {
      showToast(err.message || 'Failed to create salary increment request.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModuleGuard
      config={EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG}
      can={can}
      loading={permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG.title} />

      <Row>
        <Col xl={12}>
          {/* Declarative Filter Bar */}
          <CrudFilterBar
            {...crud.filterProps}
            utilsApi={employeeSalaryIncrementRequestApi.getUtils}
            canCreate={can.create}
            canAuditViewModel={can.auditViewModel}
            onCreateClick={createModal.show}
            onOpenHistory={recordActions.modelHistoryModal.show}
          />

          {/* Smart Table with TanStack Query caching */}
          <SmartTableSection
            title="My Salary Increment Requests"
            titleIcon="solar:bill-list-broken"
            columns={columns}
            actions={actions}
            can={can}
            onRowClick={handleView}
            rowClassName="entity-list-row cursor-pointer"
            emptyText="No salary increment requests found."
            {...crud.tableProps}
          />
        </Col>
      </Row>

      {/* Standardized Create Modal */}
      <CreateSalaryIncrementRequestModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        onSubmit={handleCreate}
        submitting={submitting}
      />

      {/* Global Record History & Model History Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
}
