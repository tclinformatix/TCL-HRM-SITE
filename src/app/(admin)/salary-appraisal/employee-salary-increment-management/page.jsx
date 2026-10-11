'use client';

import { useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';

import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import SmartTableSection from '@/components/table/SmartTableSection';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import { useModal } from '@/hooks/useModalView';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useCrudList from '@/hooks/useCrudList';
import { showToast } from '@/utils/toast';

import { EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG } from './config/module.config';
import { salaryIncrementManagementApi } from './utils/salaryIncrementManagementApi';
import { useSalaryIncrementManagementTableConfig } from './hooks/useSalaryIncrementManagementTableConfig';
import CreateSalaryIncrementModal from './modals/CreateSalaryIncrementModal';

export default function EmployeeSalaryIncrementManagementPage() {
  const router = useRouter();

  // 1. Declarative RBAC Permissions
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG
  );

  // 2. Universal CRUD List Engine (handles company scoping, URL filters, pagination, caching)
  const crud = useCrudList(
    EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG,
    salaryIncrementManagementApi
  );

  // 3. Modals & Actions
  const createModal = useModal();
  const [submittingCreate, setSubmittingCreate] = useState(false);

  const recordActions = useRecordActions({
    modelName: EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG.modelName,
    basePath: EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG.basePath,
    selectedCompany: crud.company,
    historyApiFn: salaryIncrementManagementApi.getHistory,
    modelHistoryApiFn: salaryIncrementManagementApi.getModelHistory,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name ||
      row?.employee_details?.employee_id ||
      'Salary Increment Request',
  });

  const { columns, actions } = useSalaryIncrementManagementTableConfig({
    can,
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
  });

  const handleCreate = async (payload) => {
    setSubmittingCreate(true);
    try {
      const res = await salaryIncrementManagementApi.create(payload);
      showToast('Salary increment request created successfully.', 'success');
      createModal.hide();
      if (res?.id) {
        router.push(`${EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG.basePath}/${res.id}`);
      } else {
        crud.refetch();
      }
    } catch (err) {
      console.error('Failed to create salary increment:', err);
      showToast(err.message || 'Failed to create salary increment request', 'danger');
    } finally {
      setSubmittingCreate(false);
    }
  };

  return (
    <ModuleGuard
      config={EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG}
      can={can}
      loading={permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG.title} />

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

          {/* Smart Table with flicker-free TanStack Query data */}
          <SmartTableSection
            title="Salary Increment Requests"
            titleIcon={EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG.icon}
            columns={columns}
            actions={actions}
            can={can}
            onRowClick={recordActions.handleView}
            rowClassName="entity-list-row cursor-pointer"
            emptyText="No salary increment requests found."
            {...crud.tableProps}
          />
        </Col>
      </Row>

      {/* Create Salary Increment Modal */}
      <CreateSalaryIncrementModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreate}
        companies={crud.companies}
        preselectedCompany={crud.company}
        submitting={submittingCreate}
      />

      {/* Global Action Modals (Record History & Model History) */}
      <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
}
