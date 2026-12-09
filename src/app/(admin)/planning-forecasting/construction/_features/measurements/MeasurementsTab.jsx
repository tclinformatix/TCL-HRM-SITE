'use client';

import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-bootstrap';
import {
  ActionConfirmModal,
  SmartTableSection,
  showToast,
  useModal,
  useWorkspaceList,
  useWorkspaceScope,
} from '@/core';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import ConstructionFilterBar from '../../_shared/ConstructionFilterBar';
import { useStaticOptionMaps } from '../../_shared/useConstructionOptionMaps';
import { measurementApi } from '../../utils/constructionApi';
import MeasurementStats from './components/MeasurementStats';
import useMeasurementTableConfig from './hooks/useMeasurementTableConfig';
import CreateEditMeasurementModal from './modals/CreateEditMeasurementModal';
import ViewMeasurementModal from './modals/ViewMeasurementModal';

const MeasurementsTab = () => {
  const { companyId, can } = useWorkspaceScope();

  const MEASUREMENT_FILTERS = [
    {
      key: 'project_code',
      label: 'Project',
      apiKey: 'project',
      responseKey: 'projects',
      searchParam: 'project_search',
      pageParam: 'projects_page',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
    {
      key: 'boq_line',
      label: 'BOQ Line',
      apiKey: 'boq_line',
      responseKey: 'boq_line',
      dependsOn: 'project_code',
      dependencyParam: 'project_code',
      searchParam: 'boq_line_search',
      pageParam: 'boq_line_page',
      valueKey: 'id',
      labelKey: (item) =>
        item.item_name && item.item_name !== 'null' && item.item_name !== 'None'
          ? `${item.code} - ${item.item_name}`
          : item.code,
    },
    {
      key: 'status',
      label: 'Status',
      isStatic: true,
      responseKey: 'status',
      valueKey: 'id',
      labelKey: 'name',
    },
  ];

  const staticUtils = useStaticOptionMaps(measurementApi.getUtils, 'measurements', {
    status: 'status',
  });

  const {
    rows,
    pagination,
    loading,
    apiError,
    setApiError,
    reload: reloadMeasurements,
    pageSize,
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
    handlePageChange,
    handlePageSizeChange,
  } = useWorkspaceList({
    queryKey: ['construction-measurements', companyId],
    queryFn: ({ page, pageSize: size, filters }) => {
      if (!filters.project_code) {
        return Promise.resolve({
          results: [],
          count: 0,
          total_pages: 1,
          current_page: 1,
        });
      }
      return measurementApi.list({
        company_id: companyId,
        page,
        page_size: size,
        project_code: filters.project_code || undefined,
        boq_line: filters.boq_line || undefined,
        status: filters.status || undefined,
      });
    },
    enabled: Boolean(companyId),
    filterKeys: ['project_code', 'boq_line', 'status'],
    dependentFilters: { project_code: ['boq_line'] },
    errorMessage: 'Failed to load measurements.',
  });

  const [progress, setProgress] = useState(null);
  const loadPhysicalProgress = useCallback(async (projCode) => {
    if (!projCode) {
      setProgress(null);
      return;
    }
    try {
      const p = await measurementApi.physicalProgress(projCode);
      setProgress(p?.data || p);
    } catch {
      setProgress(null);
    }
  }, []);

  useEffect(() => {
    loadPhysicalProgress(activeFilters.project_code);
  }, [activeFilters.project_code, loadPhysicalProgress]);

  const load = () => {
    reloadMeasurements();
    loadPhysicalProgress(activeFilters.project_code);
  };

  const recordActions = useRecordActions({
    modelName: 'Measurement',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: measurementApi.remove,
    historyApiFn: measurementApi.getHistory,
    modelHistoryApiFn: measurementApi.getModelHistory,
    onDeleteSuccess: () => {
      load();
    },
    recordLabel: (r) => r.measurement_no || `#${r.id}`,
  });

  const createEditModal = useModal();
  const [editingId, setEditingId] = useState(null);

  const viewModal = useModal();
  const [viewingId, setViewingId] = useState(null);
  const [viewingDetails, setViewingDetails] = useState(null);
  const [loadingViewId, setLoadingViewId] = useState(null);

  const [verifyingRecord, setVerifyingRecord] = useState(null);
  const [verifyingSubmitting, setVerifyingSubmitting] = useState(false);

  const handleEdit = (row) => {
    setEditingId(row.id);
    createEditModal.show();
  };

  const handleCreate = () => {
    setEditingId(null);
    createEditModal.show();
  };

  const handleView = async (row) => {
    setViewingId(row.id);
    setLoadingViewId(row.id);
    try {
      const res = await measurementApi.get(row.id);
      setViewingDetails(res?.data || res);
      viewModal.show();
    } catch (err) {
      showToast(err.message || 'Failed to fetch details.', 'danger');
    } finally {
      setLoadingViewId(null);
    }
  };

  const confirmVerify = async () => {
    if (!verifyingRecord) return;
    setVerifyingSubmitting(true);
    try {
      await measurementApi.verify(verifyingRecord.id);
      showToast('Measurement verified — physical % pushed to schedule.', 'success');
      setVerifyingRecord(null);
      load();
    } catch (err) {
      showToast(err.message || 'Verify failed.', 'danger');
    } finally {
      setVerifyingSubmitting(false);
    }
  };

  const { columns, actions } = useMeasurementTableConfig({
    onEdit: handleEdit,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    onVerify: setVerifyingRecord,
    onView: handleView,
    loadingViewId,
    can,
    staticUtils,
  });

  return (
    <>
      {apiError && (
        <Alert variant="danger" dismissible onClose={() => setApiError(null)} className="mb-3">
          {apiError?.message || 'Failed to load measurements.'}
        </Alert>
      )}

      <ConstructionFilterBar
        utilsApi={measurementApi.getUtils}
        companyId={companyId}
        filters={MEASUREMENT_FILTERS}
        activeFilters={activeFilters}
        activeFilterCount={activeFilterCount}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
        showCreate={can.create}
        onCreate={handleCreate}
        createLabel="Record Measurement"
        createDisabled={!companyId || !activeFilters.project_code}
        showHistory={can.auditViewModel}
        onHistory={recordActions.modelHistoryModal.show}
      />

      <MeasurementStats progress={progress} rows={rows} activeFilters={activeFilters} />

      <SmartTableSection
        label="Work Measurements"
        data={rows}
        columns={columns}
        actions={actions}
        can={can}
        pagination={pagination}
        tableLoading={loading}
        pageSize={pageSize}
        onPageSizeChange={handlePageSizeChange}
        onPageChange={handlePageChange}
        company={Boolean(companyId && activeFilters.project_code)}
        emptyText="No measurements recorded."
        selectCompanyText={!companyId ? 'Select a company first.' : 'Select a project to view measurements.'}
        onRowClick={(row) => {
          if (row.status === 'draft' && can.update) {
            handleEdit(row);
          } else {
            handleView(row);
          }
        }}
      />

      <CreateEditMeasurementModal
        show={createEditModal.open}
        onHide={createEditModal.hide}
        project={activeFilters.project_code}
        measurementId={editingId}
        onSaved={load}
      />

      <ViewMeasurementModal
        show={viewModal.open}
        onHide={() => {
          viewModal.hide();
          setViewingDetails(null);
        }}
        measurementId={viewingId}
        details={viewingDetails}
      />

      <ActionConfirmModal
        show={!!verifyingRecord}
        onHide={() => setVerifyingRecord(null)}
        onConfirm={confirmVerify}
        actionName="Verify"
        variant="success"
        message="Are you sure you want to verify this measurement? This will push the physical progress percentage to the schedule."
        itemName={verifyingRecord ? `Measurement No: ${verifyingRecord.measurement_no}` : ''}
        submitting={verifyingSubmitting}
      />

      <ModuleActionModals recordActions={recordActions} />
    </>
  );
};

export default MeasurementsTab;
