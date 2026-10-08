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

import { TERMINATION_CONFIG } from './config/module.config';
import { terminationApi } from './utils/terminationApi';
import { useTerminationTableConfig } from './hooks/useTerminationTableConfig';
import CreateTerminationModal from './modals/CreateTerminationModal';

export default function EmployeeTerminationManagementPage() {
  const router = useRouter();

  // 1. Declarative RBAC Permissions
  const { loading: permissionsLoading, can } = useFeaturePermissions(TERMINATION_CONFIG);

  // 2. Universal CRUD List Engine (handles company, URL filters, pagination, TanStack Query)
  const crud = useCrudList(TERMINATION_CONFIG, terminationApi);

  // 3. Modals & Actions
  const createModal = useModal();
  const recordActions = useRecordActions({
    modelName: TERMINATION_CONFIG.modelName,
    basePath: TERMINATION_CONFIG.basePath,
    selectedCompany: crud.company,
    historyApiFn: terminationApi.getHistory,
    modelHistoryApiFn: terminationApi.getModelHistory,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name || row?.employee_details?.name || 'Termination Record',
  });

  const { columns, actions } = useTerminationTableConfig({
    can,
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
  });

  return (
    <ModuleGuard
      config={TERMINATION_CONFIG}
      can={can}
      loading={permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={TERMINATION_CONFIG.title} />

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
            title="Termination Records"
            titleIcon="solar:user-block-broken"
            columns={columns}
            actions={actions}
            can={can}
            onRowClick={recordActions.handleView}
            rowClassName="entity-list-row cursor-pointer"
            emptyText="No termination records found."
            {...crud.tableProps}
          />
        </Col>
      </Row>

      {/* Create Termination Modal */}
      <CreateTerminationModal
        show={createModal.open}
        onHide={createModal.hide}
        companies={crud.companies}
        preselectedCompany={crud.company}
        onSuccess={(res) => {
          if (res?.id) {
            router.push(`${TERMINATION_CONFIG.basePath}/${res.id}`);
          } else {
            crud.refetch();
          }
        }}
      />

      {/* Global Action Modals (Record History & Model History) */}
      <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
}
