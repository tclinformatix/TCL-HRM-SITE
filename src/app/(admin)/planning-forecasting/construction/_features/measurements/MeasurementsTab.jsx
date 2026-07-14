'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Row, Col } from 'react-bootstrap'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { formatAmount } from '@/utils/numberFormatter'
import KpiStat from '@/components/planning/KpiStat'
import { measurementApi } from '../../utils/constructionApi'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import useFetchList from '@/hooks/useFetchList'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import SmartTableSection from '@/components/table/SmartTableSection'

// Sub-components, hooks & modals
import MeasurementFilters from './components/MeasurementFilters'
import useMeasurementTableConfig from './hooks/useMeasurementTableConfig'
import CreateEditMeasurementModal from './modals/CreateEditMeasurementModal'

const MeasurementsTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('construction-measurement')

  const {
    fields,
    handleFilterChange,
    handleClearFilters,
    pageNo,
    pageSize,
    activeFilters,
    activeFilterCount,
    appliedFilters,
    options,
    patchUrl,
  } = useDependencyDropdowns(measurementApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    project: {
      dependsOn: 'company',
      apiKey: 'project',
      queryParamKey: 'project_code',
      responseKey: 'projects',
      searchParam: 'project_search',
      pageParam: 'projects_page',
      label: 'Project',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
    boq_line: {
      dependsOn: 'project',
      apiKey: 'boq_line',
      queryParamKey: 'boq_line',
      responseKey: 'boq_line',
      searchParam: 'boq_line_search',
      pageParam: 'boq_line_page',
      label: 'BOQ Line',
      valueKey: 'id',
      labelKey: (item) => (item.item_name && item.item_name !== 'null' && item.item_name !== 'None') ? `${item.code} - ${item.item_name}` : item.code,
    },
    status: {
      apiKey: 'static',
      responseKey: 'status',
      queryParamKey: 'status',
      label: 'Status',
      valueKey: 'id',
      labelKey: 'name',
    },
  })

  const staticUtils = useMemo(() => {
    const statusMap = {}
    ;(options.status || []).forEach((o) => {
      statusMap[o.value] = o.label
    })
    return {
      status: statusMap,
    }
  }, [options.status])

  const handlePageChange = useCallback((newPage) => {
    patchUrl({ page: String(newPage) })
  }, [patchUrl])

  const handlePageSizeChange = useCallback((newSize) => {
    patchUrl({
      page_size: String(newSize),
      page: '1',
    })
  }, [patchUrl])

  const {
    dataList: rows,
    pagination,
    loading,
    apiError,
    setApiError,
    fetchList: fetchMeasurements,
  } = useFetchList(
    (compId, size, pageNum, activeFlts) => {
      if (!activeFlts.project_code) {
        return Promise.resolve({
          results: [],
          count: 0,
          total_pages: 1,
          current_page: 1,
        })
      }
      return measurementApi.list({
        company_id: compId,
        page: pageNum,
        page_size: size,
        project_code: activeFlts.project_code || undefined,
        boq_line: activeFlts.boq_line || undefined,
        status: activeFlts.status || undefined,
      })
    },
    {
      companyId: companyId,
      page: pageNo,
      pageSize: pageSize,
      filters: {
        project_code: activeFilters.project_code || undefined,
        boq_line: activeFilters.boq_line || undefined,
        status: activeFilters.status || undefined,
      },
      autoFetch: !permissionsLoading,
      passAsObject: false,
      errorMessage: 'Failed to load measurements.',
    }
  )

  const [progress, setProgress] = useState(null)
  const loadPhysicalProgress = useCallback(async (projCode) => {
    if (!projCode) {
      setProgress(null)
      return
    }
    try {
      const p = await measurementApi.physicalProgress(projCode)
      setProgress(p?.data || p)
    } catch {
      setProgress(null)
    }
  }, [])

  useEffect(() => {
    loadPhysicalProgress(activeFilters.project_code)
  }, [activeFilters.project_code, loadPhysicalProgress])

  const load = () => {
    fetchMeasurements(companyId, pageNo, pageSize, activeFilters)
    loadPhysicalProgress(activeFilters.project_code)
  }

  const recordActions = useRecordActions({
    modelName: 'Measurement',
    selectedCompany: companyId,
    urlCompanyKey: 'company_id',
    deleteApiFn: measurementApi.remove,
    historyApiFn: measurementApi.getHistory,
    modelHistoryApiFn: measurementApi.getModelHistory,
    onDeleteSuccess: () => {
      load()
    },
    recordLabel: (r) => r.measurement_no || `#${r.id}`,
  })

  const createEditModal = useModal()
  const [editingId, setEditingId] = useState(null)

  const handleEdit = (row) => {
    setEditingId(row.id)
    createEditModal.show()
  }

  const handleCreate = () => {
    setEditingId(null)
    createEditModal.show()
  }

  const verify = async (row) => {
    try {
      await measurementApi.verify(row.id)
      showToast('Measurement verified — physical % pushed to schedule.', 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Verify failed.', 'danger')
    }
  }

  const { columns, actions } = useMeasurementTableConfig({
    onEdit: handleEdit,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
    onVerify: verify,
    can,
    staticUtils,
  })

  const overall = progress?.overall_progress_pct ?? progress?.overall_pct ?? progress?.physical_progress_pct

  if (!can.view && !permissionsLoading) {
    return <AccessDeniedView tabName="Measurement" />
  }

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading}
      subName="Planning & Forecasting"
      title="Measurement"
      message="Checking permissions…"
    >
      <MeasurementFilters
        fields={fields}
        filterKeys={['project_code', 'boq_line', 'status']}
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
        handleFilterChange={handleFilterChange}
        handleClearFilters={handleClearFilters}
        showCreate={can.create}
        onCreate={handleCreate}
        createDisabled={!companyId || !activeFilters.project_code}
        showHistory={can.auditViewModel}
        onHistory={recordActions.modelHistoryModal.show}
      />

      {activeFilters.project_code && progress && (
        <Row className="g-2 mb-3 animate__animated animate__fadeIn">
          <Col xs={6} md={3}>
            <KpiStat
              label="Physical %"
              value={overall != null ? `${Number(overall).toFixed(1)}%` : '—'}
              icon="solar:ruler-broken"
              variant="primary"
            />
          </Col>
          <Col xs={6} md={3}>
            <KpiStat
              label="Measured Value"
              value={progress.measured_value != null ? formatAmount(progress.measured_value) : '—'}
              icon="solar:wallet-money-broken"
              variant="info"
            />
          </Col>
          <Col xs={6} md={3}>
            <KpiStat
              label="BOQ Lines"
              value={progress.line_count ?? progress.total_lines ?? '—'}
              icon="solar:list-broken"
              variant="secondary"
            />
          </Col>
          <Col xs={6} md={3}>
            <KpiStat
              label="Verified"
              value={rows.filter((r) => r.status === 'verified' || r.status === 'billed').length}
              icon="solar:check-circle-broken"
              variant="success"
            />
          </Col>
        </Row>
      )}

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
        company={companyId && activeFilters.project_code}
        emptyText="No measurements recorded."
        selectCompanyText={!companyId ? 'Select a company first.' : 'Select a project to view measurements.'}
        onRowClick={(row) => {
          if (row.status === 'draft' && can.update) {
            handleEdit(row)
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

      <ModuleActionModals recordActions={recordActions} />
    </ModuleStateGuard>
  )
}

export default MeasurementsTab
