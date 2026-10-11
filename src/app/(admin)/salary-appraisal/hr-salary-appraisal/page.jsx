'use client';

import { useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';

import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import SmartTableSection from '@/components/table/SmartTableSection';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import AppButton from '@/components/ui/AppButton';
import { useModal } from '@/hooks/useModalView';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useCrudList from '@/hooks/useCrudList';
import { showToast } from '@/utils/toast';

import { HR_SALARY_APPRAISAL_CONFIG } from './config/module.config';
import { hrSalaryAppraisalApi } from './utils/hrSalaryAppraisalApi';
import { useHrSalaryAppraisalTableConfig } from './hooks/useHrSalaryAppraisalTableConfig';
import CreateSalaryAppraisalModal from './modals/CreateSalaryAppraisalModal';

export default function HrSalaryAppraisalPage() {
  const router = useRouter();

  // 1. Declarative RBAC Permissions
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    HR_SALARY_APPRAISAL_CONFIG
  );

  // 2. Universal CRUD List Engine (handles company scoping, URL filters, pagination, caching)
  const crud = useCrudList(HR_SALARY_APPRAISAL_CONFIG, hrSalaryAppraisalApi);

  // 3. Modals & Actions
  const createModal = useModal();
  const [submittingCreate, setSubmittingCreate] = useState(false);
  const [exportFormat, setExportFormat] = useState(null);

  const recordActions = useRecordActions({
    modelName: HR_SALARY_APPRAISAL_CONFIG.modelName,
    basePath: HR_SALARY_APPRAISAL_CONFIG.basePath,
    selectedCompany: crud.company,
    historyApiFn: hrSalaryAppraisalApi.getHistory,
    modelHistoryApiFn: hrSalaryAppraisalApi.getModelHistory,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name ||
      row?.employee_details?.employee_id ||
      'Salary Appraisal',
  });

  const { columns, actions } = useHrSalaryAppraisalTableConfig({
    can,
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
  });

  const handleCreate = async (payload) => {
    setSubmittingCreate(true);
    try {
      const res = await hrSalaryAppraisalApi.create(payload);
      showToast('Salary appraisal created successfully.', 'success');
      createModal.hide();
      if (res?.id) {
        router.push(`${HR_SALARY_APPRAISAL_CONFIG.basePath}/${res.id}`);
      } else {
        crud.refetch();
      }
    } catch (err) {
      console.error('Failed to create salary appraisal:', err);
      showToast(err.message || 'Failed to create salary appraisal', 'danger');
    } finally {
      setSubmittingCreate(false);
    }
  };

  const handleExport = async (format) => {
    if (!crud.company) {
      showToast('Please select a company to export reports.', 'warning');
      return;
    }
    setExportFormat(format);
    try {
      const params = {
        company_id: crud.company,
        ...(crud.activeFilters || {}),
        search: crud.searchText || '',
      };
      if (format === 'pdf') {
        await hrSalaryAppraisalApi.exportPdf(params);
      } else {
        await hrSalaryAppraisalApi.exportExcel(params);
      }
      showToast(`Exported ${format.toUpperCase()} report successfully.`, 'success');
    } catch (err) {
      console.error('Failed to export report:', err);
      showToast(err.message || `Failed to export ${format.toUpperCase()} report`, 'danger');
    } finally {
      setExportFormat(null);
    }
  };

  const exportButtons =
    can.export || can.excel_export ? (
      <div className="d-flex align-items-center gap-1">
        {can.export && (
          <AppButton
            variant="outline-danger"
            size="sm"
            icon="solar:document-text-broken"
            onClick={() => handleExport('pdf')}
            loading={exportFormat === 'pdf'}
            disabled={Boolean(exportFormat)}
          >
            PDF
          </AppButton>
        )}
        {can.excel_export && (
          <AppButton
            variant="outline-success"
            size="sm"
            icon="solar:file-spreadsheet-broken"
            onClick={() => handleExport('excel')}
            loading={exportFormat === 'excel'}
            disabled={Boolean(exportFormat)}
          >
            Excel
          </AppButton>
        )}
      </div>
    ) : null;

  return (
    <ModuleGuard
      config={HR_SALARY_APPRAISAL_CONFIG}
      can={can}
      loading={permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={HR_SALARY_APPRAISAL_CONFIG.title} />

      <Row>
        <Col xl={12}>
          {/* Declarative Filter Bar */}
          <CrudFilterBar
            {...crud.filterProps}
            canCreate={can.create}
            canAuditViewModel={can.auditViewModel}
            onCreateClick={createModal.show}
            onOpenHistory={recordActions.modelHistoryModal.show}
            extraActions={exportButtons}
          />

          {/* Smart Table with flicker-free TanStack Query data */}
          <SmartTableSection
            title="Salary Appraisal Records"
            titleIcon={HR_SALARY_APPRAISAL_CONFIG.icon}
            columns={columns}
            actions={actions}
            can={can}
            onRowClick={recordActions.handleView}
            rowClassName="entity-list-row cursor-pointer"
            emptyText="No salary appraisal records found."
            {...crud.tableProps}
          />
        </Col>
      </Row>

      {/* Create Salary Appraisal Modal */}
      <CreateSalaryAppraisalModal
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
