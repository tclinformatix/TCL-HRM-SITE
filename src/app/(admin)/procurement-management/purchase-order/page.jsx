'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModal } from '@/hooks/useModalView'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'
import useUtilsOptions from '@/hooks/useUtilsOptions'

import { purchaseOrderApi } from './utils/purchaseOrderApi'
import PurchaseOrderFilters from './components/PurchaseOrderFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { usePurchaseOrderTableConfig } from './hooks/usePurchaseOrderTableConfig'
import CreatePurchaseOrderModal from './components/CreatePurchaseOrderModal'

const FEATURE_NAME = 'purchase-order'

const PurchaseOrdersPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()

  // 1. Permissions
  const { loading: permissionsLoading, can: poPermissions } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'audit-view', 'audit-view-model', 'submit', 'cancel', 'resubmit'
  ])

  const can = useMemo(
    () => ({
      view: poPermissions.view,
      create: poPermissions.create,
      update: poPermissions.update,
      auditView: poPermissions.auditView,
      auditViewModel: poPermissions.auditViewModel,
      submit: poPermissions.submit,
      resubmit: poPermissions.resubmit,
      cancel: poPermissions.cancel,
    }),
    [poPermissions]
  )

  // 2. Utils Loader
  const [company, setCompany] = useState('')

  const {
    initLoading,
    companies = [],
    purchase_order_status: rawStatuses = {},
  } = useModuleUtils(
    purchaseOrderApi.getUtils,
    {
      companies: [],
      purchase_order_status: {},
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company_id',
      errorMessage: 'Failed to load Purchase Order options',
      useParamsObject: true,
    }
  )

  // Paginated, server-searchable filter pickers (po/utils keys)
  const supplierField = useUtilsOptions(purchaseOrderApi.getUtils, 'suppliers', {
    params: { company_id: company }, enabled: !!company, labelKey: 'supplier_name',
  })
  const rfqField = useUtilsOptions(purchaseOrderApi.getUtils, 'rfq', {
    params: { company_id: company }, enabled: !!company, labelKey: (r) => r.rfq_no || String(r.id),
  })
  const raisedForPoField = useUtilsOptions(purchaseOrderApi.getUtils, 'raised_for_po', {
    params: { company_id: company }, enabled: !!company, labelKey: 'raised_no',
  })

  // Options mapping
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusOptions = useOpt(rawStatuses)
  const supplierOptions = supplierField.options
  const rfqOptions = rfqField.options
  const raisedForPoOptions = raisedForPoField.options

  // 3. Filters setup
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: ['status', 'supplier', 'rfq', 'raised_for_po', 'date_from', 'date_to', 'po_creation_type', 'settlement_mode'],
    defaultPageSize: 10,
    urlCompanyKey: 'company_id',
  })

  // 4. Fetch Paginated List
  const fetchPoList = useCallback(async (companyId, size, pageNum, filters) => {
    return purchaseOrderApi.list(companyId, size, pageNum, filters)
  }, [])

  const {
    dataList: purchaseOrders,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchPurchaseOrders,
  } = useFetchList(fetchPoList, {
    errorMessage: 'Failed to fetch purchase orders.',
  })

  useEffect(() => {
    if (company && !initLoading) {
      fetchPurchaseOrders(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchPurchaseOrders, initLoading])

  // Modals & Record Actions Setup
  const createModal = useModal()
  const recordActions = useRecordActions({
    modelName: 'Purchase Order',
    basePath: '/procurement-management/purchase-order',
    selectedCompany: company,
    urlCompanyKey: 'company_id',
    historyApiFn: purchaseOrderApi.getPoHistory,
    modelHistoryApiFn: purchaseOrderApi.getPoModelHistory,
    recordLabel: (row) => row?.po_no || 'Purchase Order',
    onDeleteSuccess: () => {
      fetchPurchaseOrders(company, pageNo, pageSize, activeFilters)
    },
  })

  const [initialMode, setInitialMode] = useState('')
  const [initialSourceId, setInitialSourceId] = useState('')
  const [initialSourceLabel, setInitialSourceLabel] = useState('')

  useEffect(() => {
    if (searchParams.get('create') === 'true' && can.create) {
      const mode = searchParams.get('mode') || ''
      const sourceId = searchParams.get('source_id') || ''
      const sourceLabel = searchParams.get('source_label') || ''
      setInitialMode(mode)
      setInitialSourceId(sourceId)
      setInitialSourceLabel(sourceLabel)
      createModal.show()
      patchUrl({}, ['create', 'mode', 'source_id', 'source_label'])
    }
  }, [searchParams, can.create, patchUrl, createModal])

  const handleViewDetails = useCallback(
    (row) => {
      router.push(`/procurement-management/purchase-order/${row.id}?company_id=${company}`)
    },
    [router, company]
  )

  const { columns, actions } = usePurchaseOrderTableConfig({
    recordHistory: recordActions.recordHistoryModal,
    onView: handleViewDetails,
  })

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Procurement Management"
        title="Purchase Orders"
      >
        <PageTitle title="Purchase Orders" />

        <Row>
          <Col xl={12}>
            <PurchaseOrderFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusOptions}
              supplierOptions={supplierOptions}
              supplierDropdown={supplierField.dropdownProps}
              rfqOptions={rfqOptions}
              rfqDropdown={rfqField.dropdownProps}
              raisedForPoOptions={raisedForPoOptions}
              raisedForPoDropdown={raisedForPoField.dropdownProps}
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              onResetFilter={handleClearFilters}
              onClearFilters={handleClearFilters}
              canResetFilter={activeFilterCount > 0}
              canCreate={can.create}
              onCreateClick={createModal.show}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            <SmartTableSection
              title="All Purchase Orders"
              titleIcon="solar:clipboard-list-broken"
              company={company}
              data={purchaseOrders}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by PO No, Requisition No…"
              searchText={searchText}
              onSearchChange={setSearchText}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onRowClick={handleViewDetails}
              rowClassName="entity-list-row cursor-pointer"
              emptyText="No Purchase Orders Found."
              selectCompanyText="Select A Company To Load Purchase Orders."
            />
          </Col>
        </Row>

        <CreatePurchaseOrderModal
          show={createModal.open}
          onHide={() => {
            createModal.hide()
            setInitialMode('')
            setInitialSourceId('')
            setInitialSourceLabel('')
          }}
          companyId={company}
          initialCreationType={initialMode}
          initialRaisedForPoId={initialSourceId}
          initialRaisedForPoLabel={initialSourceLabel}
          onSuccess={(newPo) => {
            setInitialMode('')
            setInitialSourceId('')
            setInitialSourceLabel('')
            if (newPo?.id) {
              router.push(`/procurement-management/purchase-order/${newPo.id}?company_id=${company}`)
            } else {
              fetchPurchaseOrders(company, pageNo, pageSize, activeFilters)
            }
          }}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default PurchaseOrdersPage
