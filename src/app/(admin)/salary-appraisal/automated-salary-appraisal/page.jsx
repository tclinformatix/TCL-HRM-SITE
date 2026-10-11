'use client';

import { useState } from 'react';
import { Col, Row } from 'react-bootstrap';

import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import SmartTableSection from '@/components/table/SmartTableSection';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import ExportDropdown from '@/components/ui/ExportDropdown';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useCrudList from '@/hooks/useCrudList';
import { showToast } from '@/utils/toast';

import { AUTOMATED_SALARY_APPRAISAL_CONFIG } from './config/module.config';
import { automatedSalaryAppraisalApi } from './utils/automatedSalaryAppraisalApi';
import { useAutomatedSalaryAppraisalTableConfig } from './hooks/useAutomatedSalaryAppraisalTableConfig';

export default function AutomatedSalaryAppraisalPage() {
  // 1. Declarative RBAC Permissions
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    AUTOMATED_SALARY_APPRAISAL_CONFIG
  );

  // 2. Universal CRUD List Engine (handles company scoping, URL filters, pagination, caching)
  const crud = useCrudList(
    AUTOMATED_SALARY_APPRAISAL_CONFIG,
    automatedSalaryAppraisalApi
  );

  // 3. Actions & Modals
  const [exportFormat, setExportFormat] = useState(null);

  const recordActions = useRecordActions({
    modelName: AUTOMATED_SALARY_APPRAISAL_CONFIG.modelName,
    basePath: AUTOMATED_SALARY_APPRAISAL_CONFIG.basePath,
    selectedCompany: crud.company,
    historyApiFn: automatedSalaryAppraisalApi.getHistory,
    modelHistoryApiFn: automatedSalaryAppraisalApi.getModelHistory,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name ||
      row?.employee_details?.employee_id ||
      'Automated Appraisal',
  });

  const { columns, actions } = useAutomatedSalaryAppraisalTableConfig({
    can,
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
  });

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
        await automatedSalaryAppraisalApi.exportPdf(params);
      } else {
        await automatedSalaryAppraisalApi.exportExcel(params);
      }
      showToast(`Exported ${format.toUpperCase()} report successfully.`, 'success');
    } catch (err) {
      console.error('Failed to export report:', err);
      showToast(err.message || `Failed to export ${format.toUpperCase()} report`, 'danger');
    } finally {
      setExportFormat(null);
    }
  };

  const exportAction = (
    <ExportDropdown
      onExport={handleExport}
      can={can}
      exportFormat={exportFormat}
    />
  );

  return (
    <ModuleGuard
      config={AUTOMATED_SALARY_APPRAISAL_CONFIG}
      can={can}
      loading={permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={AUTOMATED_SALARY_APPRAISAL_CONFIG.title} />

      <Row>
        <Col xl={12}>
          {/* Declarative Filter Bar */}
          <CrudFilterBar
            {...crud.filterProps}
            canCreate={false}
            canAuditViewModel={can.auditViewModel}
            onOpenHistory={recordActions.modelHistoryModal.show}
            extraActions={exportAction}
          />

          {/* Smart Table with flicker-free TanStack Query data */}
          <SmartTableSection
            title="Automated Appraisal Records"
            titleIcon={AUTOMATED_SALARY_APPRAISAL_CONFIG.icon}
            columns={columns}
            actions={actions}
            can={can}
            onRowClick={recordActions.handleView}
            rowClassName="entity-list-row cursor-pointer"
            emptyText="No automated appraisal records found."
            {...crud.tableProps}
          />
        </Col>
      </Row>

      {/* Global Action Modals (Record History & Model History) */}
      <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
}
