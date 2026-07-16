'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import SmartTableSection from '@/components/table/SmartTableSection'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { useModal } from '@/hooks/useModalView'
import VendorBillFilters from './components/VendorBillFilters'
import { useVendorBillTableConfig } from './hooks/useVendorBillTableConfig'
import VendorBillModal from './modals/VendorBillModal'
import VendorBillActionModal from './modals/VendorBillActionModal'
import { vendorBillApi } from './utils/vendorBillApi'
import { BILL_STATUSES, MATCH_STATUSES, allowedActions, toArray } from './utils/helper'
import { usePageSetup } from './utils/usePageSetup'

const VendorBillPage = () => {
  const router = useRouter()
  const { uiPermissions, permissionsLoading, showAlert } = usePageSetup()
  const [company, setCompany] = useState('')
  const [selectedAction, setSelectedAction] = useState(null)
  const [actionKey, setActionKey] = useState('')
  const createModal = useModal()

  const can = useMemo(
    () => ({
      view: uiPermissions.canView,
      create: uiPermissions.canCreate,
      update: uiPermissions.canUpdate,
    }),
    [uiPermissions],
  )

  const fetchVendorBillUtils = useCallback(async (companyId) => {
    if (companyId) {
      const response = await vendorBillApi.lookups.suppliers(companyId)
      return { suppliers: toArray(response?.results ?? response?.data ?? response) }
    }

    const response = await vendorBillApi.lookups.companies()
    return { companies: toArray(response?.companies ?? response) }
  }, [])

  const {
    initLoading,
    companies = [],
    suppliers = [],
  } = useModuleUtils(
    fetchVendorBillUtils,
    {
      companies: [],
      suppliers: {
        default: [],
        deps: [company],
      },
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company_id',
      errorMessage: 'Failed to load Vendor Bill options',
    },
  )

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const supplierOptions = useOpt(suppliers, 'id', (supplier) => supplier.supplier_name || supplier.name || supplier.id)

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
    filterKeys: ['status', 'match_status', 'supplier'],
    defaultPageSize: 10,
    urlCompanyKey: 'company_id',
  })

  const fetchVendorBillsList = useCallback(async (_companyId, size, page, filters) => {
    return vendorBillApi.bills.fetch({
      status: filters.status,
      matchStatus: filters.match_status,
      supplier: filters.supplier,
      search: filters.search,
      page,
      pageSize: size,
    })
  }, [])

  const {
    dataList: vendorBills,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchVendorBills,
  } = useFetchList(fetchVendorBillsList, {
    errorMessage: 'Failed to fetch vendor bills.',
    mapData: (response) => toArray(response?.results ?? response?.data ?? response),
  })

  useEffect(() => {
    if (company && !initLoading && can.view) {
      fetchVendorBills(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchVendorBills, initLoading, can.view])

  const refreshList = useCallback(() => {
    fetchVendorBills(company, pageNo, pageSize, activeFilters)
  }, [company, pageNo, pageSize, activeFilters, fetchVendorBills])

  const handleViewDetails = useCallback(
    (bill) => router.push(`/procurement-management/vendor-bill/${bill.id}?company_id=${company}`),
    [router, company],
  )

  const handleLifecycleAction = useCallback(
    async (bill, key) => {
      const lifecycleAction = allowedActions(bill).find((item) => item.key === key)
      if (!lifecycleAction) return

      if (lifecycleAction.needs) {
        setSelectedAction({
          bill,
          ...lifecycleAction,
        })
        return
      }

      try {
        setActionKey(`${bill.id}:${key}`)
        if (key === 'submitApproval') await vendorBillApi.bills.submitApproval(bill.id)
        showAlert(`${lifecycleAction.label} completed`, 'success')
        refreshList()
      } catch (error) {
        showAlert(error.message || `Failed to ${lifecycleAction.label.toLowerCase()}`, 'danger')
      } finally {
        setActionKey('')
      }
    },
    [refreshList, showAlert],
  )

  const { columns, actions } = useVendorBillTableConfig({
    canUpdate: can.update,
    actionKey,
    onView: handleViewDetails,
    onLifecycleAction: handleLifecycleAction,
  })

  return (
    <ModuleStateGuard
      apiError={apiError}
      setApiError={setApiError}
      initLoading={permissionsLoading || initLoading}
      subName="Procurement Management"
      title="Vendor Bills"
    >
      <PageTitle title="Vendor Bills" />

      <Row>
        <Col xl={12}>
          <VendorBillFilters
            companyOptions={companyOptions}
            company={company}
            onCompanyChange={handleCompanyChange}
            statusOptions={BILL_STATUSES}
            matchStatusOptions={MATCH_STATUSES}
            supplierOptions={supplierOptions}
            filters={activeFilters}
            onFilterChange={handleFilterChange}
            onClearFilters={handleClearFilters}
            canResetFilter={activeFilterCount > 0}
            canCreate={can.create}
            onCreateClick={createModal.show}
          />

          <SmartTableSection
            title="All Vendor Bills"
            titleIcon="solar:bill-list-broken"
            company={company}
            data={vendorBills}
            columns={columns}
            actions={actions}
            can={can}
            pagination={pagination}
            tableLoading={tableLoading}
            searchPlaceholder="Search by Bill No, Invoice No, Supplier, PO…"
            searchText={searchText}
            onSearchChange={setSearchText}
            onPageChange={(page) => patchUrl({ page: String(page) })}
            pageSize={pageSize}
            onPageSizeChange={(size) => patchUrl({
              page_size: String(size),
              page: '1',
            })}
            onRowClick={handleViewDetails}
            rowClassName="entity-list-row cursor-pointer"
            emptyText="No Vendor Bills Found."
            selectCompanyText="Select A Company To Load Vendor Bills."
          />
        </Col>
      </Row>

      <VendorBillModal
        show={createModal.open}
        companyId={company}
        suppliers={suppliers}
        onHide={createModal.hide}
        onSaved={(bill) => {
          createModal.hide()
          if (bill?.id) handleViewDetails(bill)
          else refreshList()
        }}
        showAlert={showAlert}
      />

      <VendorBillActionModal
        action={selectedAction}
        onHide={() => setSelectedAction(null)}
        onDone={() => {
          setSelectedAction(null)
          refreshList()
        }}
        showAlert={showAlert}
      />
    </ModuleStateGuard>
  )
}

export default VendorBillPage
