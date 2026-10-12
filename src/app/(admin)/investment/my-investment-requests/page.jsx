'use client';

import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';

import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import SmartTableSection from '@/components/table/SmartTableSection';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import { useModal } from '@/hooks/useModalView';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import useCurrentEmployee from '@/hooks/useCurrentEmployee';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useCrudList from '@/hooks/useCrudList';

import { MY_INVESTMENT_CONFIG } from './config/module.config';
import { employeeInvestmentRequestApi } from './utils/employeeInvestmentRequestApi';
import { useEmployeeInvestmentRequestTableConfig } from './hooks/useEmployeeInvestmentRequestTableConfig';
import CreateEmployeeInvestmentRequestModal from './modals/CreateEmployeeInvestmentRequestModal';

export default function MyInvestmentRequestsPage() {
  const router = useRouter();

  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(MY_INVESTMENT_CONFIG);

  // 2. Authenticated Employee Profile & Company Context
  const { companyId } = useCurrentEmployee();

  // 3. Universal CRUD List Engine (Employee self-service: requireCompany: false)
  const crud = useCrudList(MY_INVESTMENT_CONFIG, employeeInvestmentRequestApi, {
    requireCompany: false,
  });

  // 3. Modals & Actions
  const createModal = useModal();
  const recordActions = useRecordActions({
    modelName: MY_INVESTMENT_CONFIG.modelName,
    basePath: MY_INVESTMENT_CONFIG.basePath,
    recordLabel: (row) => row?.investment_type_display || 'Investment Request',
  });

  const { columns, actions } = useEmployeeInvestmentRequestTableConfig({
    can,
    onView: recordActions.handleView,
  });

  return (
    <ModuleGuard
      config={MY_INVESTMENT_CONFIG}
      can={can}
      loading={permissionsLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={MY_INVESTMENT_CONFIG.title} />

      <Row>
        <Col xl={12}>
          {/* Declarative Filter Bar */}
          <CrudFilterBar
            {...crud.filterProps}
            canCreate={can.create}
            onCreateClick={createModal.show}
          />

          {/* Smart Table with flicker-free TanStack Query data */}
          <SmartTableSection
            title="My Investment Requests"
            titleIcon="solar:wallet-money-broken"
            columns={columns}
            actions={actions}
            can={can}
            onRowClick={recordActions.handleView}
            rowClassName="entity-list-row cursor-pointer"
            emptyText="No investment requests found."
            {...crud.tableProps}
          />
        </Col>
      </Row>

      {/* Create Investment Request Modal */}
      <CreateEmployeeInvestmentRequestModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        onSuccess={(res) => {
          if (res?.id) {
            router.push(`${MY_INVESTMENT_CONFIG.basePath}/${res.id}`);
          }
        }}
      />

      {/* Global Action Modals */}
      <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
}
