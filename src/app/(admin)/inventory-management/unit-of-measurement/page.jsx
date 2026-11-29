'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { uomApi, uomBulkApi } from './utils/uomApi'
import UomFilters from './components/UomFilters'
import BulkUploadModal from '@/components/bulk/BulkUploadModal'
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useUomTableConfig } from './hooks/useUomTableConfig'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModuleUtils from '@/hooks/useModuleUtils'
import CreateUomModal from './modals/CreateUomModal'

const UomPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [submitting, setSubmitting] = useState(false)

  // 1. Permission checks
  const { loading: permissionsLoading, can } = useModulePermissions('unit-of-measurement', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model',
    'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json'
  ])
  const { can: reportsCan } = useModulePermissions('inventory-reports', ['export'])

  // Selected company state
  const [company, setCompany] = useState(() => searchParams.get('company') || '')

  // 2. Utils fetch hook for lookup dropdowns
  const {
    initLoading,
    refetch: refetchUtils,
    companies = [],
  } = useModuleUtils(
    uomApi.getUtils,
    {
      companies: [],
    },
    { companyId: company, setCompanyId: setCompany, useParamsObject: true }
  )

  // 3. Fetch list hook
  const {
    dataList: uoms,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchUoms,
  } = useFetchList(uomApi.list, {
    errorMessage: 'Failed to fetch UOMs.',
  })

  // 4. URL filters sync hook
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    handleFilterChange,
    handleClearFilters: handleResetFilter,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: [],
  })

  // Selection & modal states
  const [selectedUom, setSelectedUom] = useState(null)
  const createModal = useModal()
  const deleteConfirmModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()
  const bulkUploadModal = useModal()
  const bulkHistoryModal = useModal()

  // Fetch list whenever company, pagination or active filter parameters change
  useEffect(() => {
    if (company && !initLoading) {
      fetchUoms(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchUoms, initLoading])

  // Form Submission for Create UOM
  const handleCreateUom = async (data) => {
    setSubmitting(true)
    try {
      const res = await uomApi.create(data)
      showToast('UOM created successfully.', 'success')
      createModal.hide()
      if (res && res.id) {
        router.push(`/inventory-management/unit-of-measurement/${res.id}?company=${company}`)
      } else {
        fetchUoms(company, pageNo, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create UOM.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Delete UOM confirmation
  const handleDeleteUom = async () => {
    if (!selectedUom?.id) return
    setSubmitting(true)
    try {
      await uomApi.delete(selectedUom.id)
      showToast('UOM deleted successfully.', 'success')
      deleteConfirmModal.hide()
      setSelectedUom(null)
      fetchUoms(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to delete UOM.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Options arrays constructed via useOpt
  const companyOptions = useOpt(companies, 'id', 'company_name')

  const { columns, actions, searchPlaceholder } = useUomTableConfig({
    onView: (row) => {
      router.push(`/inventory-management/unit-of-measurement/${row.id}?company=${company}`)
    },
    onHistory: (row) => {
      setSelectedUom(row)
      recordHistoryModal.show()
    },
    onDelete: (row) => {
      setSelectedUom(row)
      deleteConfirmModal.show()
    },
  })

  return (
    <PageAccessGuard featureName="unit-of-measurement" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Inventory Management"
        title="UOM"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Unit of Measurement" />
        <Row>
          <Col xl={12}>
            <UomFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              filters={activeFilters}
              onClearFilters={handleResetFilter}
              canCreate={can.create}
              onCreateClick={createModal.show}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={modelHistoryModal.show}
              can={can}
              onBulkUpload={bulkUploadModal.show}
              onBulkHistory={bulkHistoryModal.show}
              canExport={Boolean(reportsCan?.export)}
            />

            <SmartTableSection
              data={uoms}
              columns={columns}
              actions={actions}
              can={can}
              searchPlaceholder={searchPlaceholder}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              company={company}
              onRowClick={(row) => router.push(`/inventory-management/unit-of-measurement/${row.id}?company=${company}`)}
              emptyText="No Unit of Measurement Records Found."
              selectCompanyText="Select A Company To Load Unit of Measurement Records."
            />
          </Col>
        </Row>

        <CreateUomModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreateUom}
          company={company}
          submitting={submitting}
        />

        <ActionConfirmModal
          show={deleteConfirmModal.open}
          onHide={() => {
            deleteConfirmModal.hide()
            setSelectedUom(null)
          }}
          onConfirm={handleDeleteUom}
          actionName="Delete"
          variant="danger"
          icon="solar:trash-bin-trash-broken"
          message="Are you sure you want to delete this UOM?"
          itemName={selectedUom?.name}
          submitting={submitting}
        />

        <BulkUploadModal
          show={bulkUploadModal.open}
          onHide={bulkUploadModal.hide}
          api={uomBulkApi}
          company={company}
          title="Bulk Upload UOM"
          onCompleted={() => fetchUoms(company, pageNo, pageSize, activeFilters)}
        />

        <BulkJobHistoryModal
          show={bulkHistoryModal.open}
          onHide={bulkHistoryModal.hide}
          api={uomBulkApi}
          company={company}
          title="UOM Bulk Upload History"
        />

        <HistoryViewModal
          show={modelHistoryModal.open}
          onHide={modelHistoryModal.hide}
          fetchData={uomApi.getModelHistory}
        />

        <RecordHistoryModal
          show={recordHistoryModal.open}
          onHide={() => {
            recordHistoryModal.hide()
            setSelectedUom(null)
          }}
          fetchData={() => uomApi.getHistory(selectedUom?.id)}
          modelName={`UOM: ${selectedUom?.name}`}
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default UomPage
