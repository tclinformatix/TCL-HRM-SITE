'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import ModuleStateGuard from '@/components/ModuleStateGuard'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { binLocationApi } from './utils/binLocationApi'
import BinLocationFilters from './components/BinLocationFilters'
import SmartTableSection from '@/components/SmartTableSection'
import { useBinLocationTableConfig } from './hooks/useBinLocationTableConfig'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModuleUtils from '@/hooks/useModuleUtils'
import CreateBinLocationModal from './modals/CreateBinLocationModal'

const BinLocationPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [submitting, setSubmitting] = useState(false)

  // 1. Permission checks
  const { loading: permissionsLoading, can } = useModulePermissions('bin-location', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // Selected company state
  const [company, setCompany] = useState(() => searchParams.get('company') || '')

  // 2. Utils fetch hook for lookup dropdowns
  const {
    initLoading,
    refetch: refetchUtils,
    companies = [],
    warehouse: warehouses = [],
  } = useModuleUtils(
    binLocationApi.getUtils,
    {
      companies: [],
      warehouse: { default: [], deps: [company] },
    },
    { companyId: company, setCompanyId: setCompany }
  )

  // 3. Fetch list hook
  const {
    dataList: binLocations,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchBinLocations,
  } = useFetchList(binLocationApi.list, {
    errorMessage: 'Failed to fetch bin locations.',
    mapPagination: (data) => ({
      currentPage: data?.current_page ?? 1,
      totalPage: data?.total_pages ?? 1,
      previousPage: data?.previous,
      nextPage: data?.next,
      totalRecords: data?.count ?? 0,
    }),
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
    filterKeys: ['warehouse_id', 'is_active'],
  })

  // Selection & modal states
  const [selectedBin, setSelectedBin] = useState(null)
  const createModal = useModal()
  const deleteConfirmModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()

  // Fetch list whenever company, pagination or active filter parameters change
  useEffect(() => {
    if (company && !initLoading) {
      fetchBinLocations(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchBinLocations, initLoading])

  // Form Submission for Create Bin Location
  const handleCreateBin = async (data) => {
    setSubmitting(true)
    try {
      const res = await binLocationApi.create(data)
      showToast('Bin Location created successfully.', 'success')
      createModal.hide()
      if (res && res.id) {
        router.push(`/inventory-management/bin-location/${res.id}?company=${company}`)
      } else {
        refetchUtils()
        fetchBinLocations(company, pageNo, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create bin location.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Delete Bin Location confirmation
  const handleDeleteBin = async () => {
    if (!selectedBin?.id) return
    setSubmitting(true)
    try {
      await binLocationApi.delete(selectedBin.id)
      showToast('Bin Location deleted successfully.', 'success')
      deleteConfirmModal.hide()
      setSelectedBin(null)
      fetchBinLocations(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to delete bin location.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Options arrays constructed via useOpt
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const warehouseOptions = useOpt(warehouses, 'id', 'name')

  const { columns, actions, searchPlaceholder } = useBinLocationTableConfig({
    can,
    onView: (row) => {
      router.push(`/inventory-management/bin-location/${row.id}?company=${company}`)
    },
    onHistory: (row) => {
      setSelectedBin(row)
      recordHistoryModal.show()
    },
    onDelete: (row) => {
      setSelectedBin(row)
      deleteConfirmModal.show()
    },
  })

  return (
    <PageAccessGuard featureName="bin-location" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Inventory Management"
        title="Bin Location"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Bin Location Management" />
        <Row>
          <Col xl={12}>
            <BinLocationFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              warehouseOptions={warehouseOptions}
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              onClearFilters={handleResetFilter}
              canCreate={can.create}
              onCreateClick={createModal.show}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={modelHistoryModal.show}
            />

            <SmartTableSection
              data={binLocations}
              columns={columns}
              actions={actions}
              searchPlaceholder={searchPlaceholder}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              company={company}
              onRowClick={(row) => router.push(`/inventory-management/bin-location/${row.id}?company=${company}`)}
              emptyText="No Bin Locations Found."
              selectCompanyText="Select A Company To Load Bin Locations."
            />
          </Col>
        </Row>

        <CreateBinLocationModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreateBin}
          warehouseOptions={warehouseOptions}
          submitting={submitting}
          initialFilters={activeFilters}
        />

        <ActionConfirmModal
          show={deleteConfirmModal.open}
          onHide={() => {
            deleteConfirmModal.hide()
            setSelectedBin(null)
          }}
          onConfirm={handleDeleteBin}
          actionName="Delete"
          variant="danger"
          icon="solar:trash-bin-trash-broken"
          message="Are you sure you want to delete this bin location?"
          itemName={selectedBin?.name}
          submitting={submitting}
        />

        <HistoryViewModal
          show={modelHistoryModal.open}
          onHide={modelHistoryModal.hide}
          fetchData={binLocationApi.getModelHistory}
        />

        <RecordHistoryModal
          show={recordHistoryModal.open}
          onHide={() => {
            recordHistoryModal.hide()
            setSelectedBin(null)
          }}
          fetchData={() => binLocationApi.getHistory(selectedBin?.id)}
          modelName={`Bin Location: ${selectedBin?.name}`}
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default BinLocationPage
