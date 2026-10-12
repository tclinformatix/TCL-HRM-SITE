'use client';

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

import { EMPLOYEE_INVESTMENT_CONFIG } from './config/module.config';
import { employeeInvestmentManagementApi } from './utils/employeeInvestmentManagementApi';
import { useEmployeeInvestmentManagementTableConfig } from './hooks/useEmployeeInvestmentManagementTableConfig';
import CreateEmployeeInvestmentManagementModal from './modals/CreateEmployeeInvestmentManagementModal';

export default function EmployeeInvestmentManagementPage() {
  const router = useRouter();

  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(EMPLOYEE_INVESTMENT_CONFIG);

  // 2. Universal CRUD List Engine (handles company, URL filters, pagination, TanStack Query)
  const crud = useCrudList(EMPLOYEE_INVESTMENT_CONFIG, employeeInvestmentManagementApi);

  // 3. Modals & Actions
  const createModal = useModal();
  const recordActions = useRecordActions({
    modelName: EMPLOYEE_INVESTMENT_CONFIG.modelName,
    basePath: EMPLOYEE_INVESTMENT_CONFIG.basePath,
    selectedCompany: crud.company,
    historyApiFn: employeeInvestmentManagementApi.getHistory,
    modelHistoryApiFn: employeeInvestmentManagementApi.getModelHistory,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name
        ? `${row.employee_details.employee_full_name} (${row.investment_type_display || row.investment_type || 'Investment'})`
        : 'Employee Investment',
  });

  const { columns, actions } = useEmployeeInvestmentManagementTableConfig({
    can,
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
  });

  return (
    <ModuleGuard
      config={EMPLOYEE_INVESTMENT_CONFIG}
      can={can}
      loading={permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={EMPLOYEE_INVESTMENT_CONFIG.title} />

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
            title="Employee Investment Declarations"
            titleIcon="solar:wallet-money-broken"
            columns={columns}
            actions={actions}
            can={can}
            onRowClick={recordActions.handleView}
            rowClassName="entity-list-row cursor-pointer"
            emptyText="No investment declarations found."
            {...crud.tableProps}
          />
        </Col>
      </Row>

      {/* Create Investment Modal */}
      <CreateEmployeeInvestmentManagementModal
        show={createModal.open}
        onHide={createModal.hide}
        companies={crud.companies}
        preselectedCompany={crud.company}
        onSuccess={(res) => {
          if (res?.id) {
            router.push(`${EMPLOYEE_INVESTMENT_CONFIG.basePath}/${res.id}`);
          }
        }}
      />

      {/* Global Action Modals (Record History & Model History) */}
      <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
}
