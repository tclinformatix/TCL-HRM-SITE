'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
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

import { rfqApi } from './utils/rfqApi'
import RfqFilters from './components/RfqFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useRfqTableConfig } from './hooks/useRfqTableConfig'
import CreateRfqModal from './components/CreateRfqModal'

const FEATURE_NAME = 'request-for-quotation'

const RfqsPage = () => {
  const router = useRouter()

  // 1. Permissions
  const { loading: permissionsLoading, can: rfqPermissions } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'audit-view', 'audit-view-model', 'submit', 'cancel', 'publish'
  ])

  const can = useMemo(
    () => ({
      create: rfqPermissions.create,
      update: rfqPermissions.update,
      auditView: rfqPermissions.auditView,
      auditViewModel: rfqPermissions.auditViewModel,
      cancel: rfqPermissions.cancel,
      publish: rfqPermissions.publish,
    }),
    [rfqPermissions]
  )

  // 2. Utils Loader
  const [company, setCompany] = useState('')

  const fetchRfqUtils = useCallback(async (companyId) => {
    const response = await rfqApi.getUtils({ company_id: companyId })
    return response
  }, [])

  const {
    initLoading,
    companies = [],
    status: rawStatuses = {},
    suppliers: rawSuppliers = [],
    raised_requisitions_for_po: rawRequisitions = [],
    purchase_orders: rawPOs = [],
  } = useModuleUtils(
    fetchRfqUtils,
    {
      companies: [],
      status: {},
      suppliers: { default: [], deps: [company] },
      raised_requisitions_for_po: { default: [], deps: [company] },
      purchase_orders: { default: [], deps: [company] },
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company_id',
      errorMessage: 'Failed to load RFQ options',
    }
  )

  // Options mapping
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusOptions = useOpt(rawStatuses)
  const supplierOptions = useOpt(rawSuppliers, 'id', 'supplier_name')
  const raisedRequisitionOptions = useOpt(rawRequisitions, 'id', 'requisition_no')
  const purchaseOrderOptions = useOpt(rawPOs, 'id', (p) => p.po_no || p.po_number || String(p.id))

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
    filterKeys: ['status', 'supplier', 'raised_requisition_for_po', 'po', 'date_from', 'date_to'],
    defaultPageSize: 10,
    urlCompanyKey: 'company_id',
  })

  // 4. Fetch Paginated List
  const fetchRfqList = useCallback(async (companyId, size, pageNum, filters) => {
    return rfqApi.list(companyId, size, pageNum, filters)
  }, [])

  const {
    dataList: rfqs,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchRfqs,
  } = useFetchList(fetchRfqList, {
    errorMessage: 'Failed to fetch RFQs.',
  })

  useEffect(() => {
    if (company && !initLoading) {
      fetchRfqs(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchRfqs, initLoading])

  // Modals & Record Actions Setup
  const createModal = useModal()
  const recordActions = useRecordActions({
    modelName: 'RFQ',
    basePath: '/procurement-management/request-for-quotation',
    selectedCompany: company,
    urlCompanyKey: 'company_id',
    historyApiFn: rfqApi.getHistory,
    modelHistoryApiFn: rfqApi.getModelHistory,
    recordLabel: (row) => row?.rfq_no || 'RFQ',
    onDeleteSuccess: () => {
      fetchRfqs(company, pageNo, pageSize, activeFilters)
    },
  })

  const handleViewDetails = useCallback(
    (row) => {
      router.push(`/procurement-management/request-for-quotation/${row.id}?company_id=${company}`)
    },
    [router, company]
  )

  const { columns, actions } = useRfqTableConfig({
    can,
    setSelectedRecord: recordActions.setSelectedRecord,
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
        title="Request For Quotation (RFQ)"
      >
        <PageTitle title="Request For Quotation (RFQ)" />

        <Row>
          <Col xl={12}>
            <RfqFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusOptions}
              supplierOptions={supplierOptions}
              raisedRequisitionOptions={raisedRequisitionOptions}
              purchaseOrderOptions={purchaseOrderOptions}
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
              title="All RFQs"
              titleIcon="solar:clipboard-list-broken"
              titleBadge={pagination.totalRecords}
              company={company}
              data={rfqs}
              columns={columns}
              actions={actions}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by RFQ No, Requisition No, PO No, Status…"
              searchText={searchText}
              onSearchChange={setSearchText}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onRowClick={handleViewDetails}
              rowClassName="entity-list-row cursor-pointer"
              emptyText="No RFQs Found."
              selectCompanyText="Select A Company To Load RFQs."
            />
          </Col>
        </Row>

        <CreateRfqModal
          show={createModal.open}
          onHide={createModal.hide}
          companyId={company}
          onSuccess={(newRfq) => {
            if (newRfq?.id) {
              router.push(`/procurement-management/request-for-quotation/${newRfq.id}?company_id=${company}`)
            } else {
              fetchRfqs(company, pageNo, pageSize, activeFilters)
            }
          }}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default RfqsPage