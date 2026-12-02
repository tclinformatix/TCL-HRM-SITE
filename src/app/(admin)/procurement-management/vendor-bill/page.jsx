'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import SmartTableSection from '@/components/table/SmartTableSection'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { useModal } from '@/hooks/useModalView'
import useActionConfirm from '@/hooks/useActionConfirm'
import VendorBillFilters from './components/VendorBillFilters'
import { useVendorBillTableConfig } from './hooks/useVendorBillTableConfig'
import VendorBillModal from './modals/VendorBillModal'
import VendorBillEditModal from './modals/VendorBillEditModal'
import LifecycleActionModal from '@/components/modals/LifecycleActionModal'
import { vendorBillApi } from './utils/vendorBillApi'
import { BILL_STATUSES, MATCH_STATUSES, allowedActions, toArray, getVendorBillLifecycleModalProps } from './utils/helper'
import { usePageSetup } from './utils/usePageSetup'

const VENDOR_BILL_LIFECYCLE_MODAL_PROPS = getVendorBillLifecycleModalProps(vendorBillApi)

const VendorBillPage = () => {
  const router = useRouter()
  const { uiPermissions, permissionsLoading, showAlert } = usePageSetup()
  const [company, setCompany] = useState('')
  const [selectedAction, setSelectedAction] = useState(null)
  const [actionKey, setActionKey] = useState('')
  const [editBillId, setEditBillId] = useState(null)
  const createModal = useModal()
  const editModal = useModal()

  // ── Audit history ────────────────────────────────────────────────────────
  const [historyBill, setHistoryBill] = useState(null)
  const recordHistoryModal = useModal()
  const modelHistoryModal = useModal()

  // ── Confirm-before-submit ─────────────────────────────────────────────────
  const { triggerConfirm, confirmModalProps } = useActionConfirm()

  const can = useMemo(
    () => ({
      view: uiPermissions.canView,
      create: uiPermissions.canCreate,
      update: uiPermissions.canUpdate,
      auditView: uiPermissions.canAuditView,
      auditViewModel: uiPermissions.canAuditViewModel,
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

  const companyOptions = useOpt(companies, 'id', 'label')
  const supplierOptions = useOpt(suppliers, 'id', 'label')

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

  // Draft bills only — the API refuses an edit in any other status.
  const handleEdit = useCallback(
    (bill) => {
      setEditBillId(bill.id)
      editModal.show()
    },
    [editModal],
  )

  const closeEditModal = useCallback(() => {
    editModal.hide()
    setEditBillId(null)
  }, [editModal])

  // Per-record audit trail.
  const handleShowRecordHistory = useCallback(
    (bill) => {
      if (!can.auditView) {
        showAlert('You do not have permission to view history', 'warning')
        return
      }
      setHistoryBill(bill)
      recordHistoryModal.show()
    },
    [can.auditView, recordHistoryModal, showAlert],
  )

  // Executes a lifecycle transition once any confirmation/inputs are satisfied.
  const runLifecycleAction = useCallback(
    async (bill, key, lifecycleAction) => {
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

  const handleLifecycleAction = useCallback(
    async (bill, key) => {
      const lifecycleAction = allowedActions(bill).find((item) => item.key === key)
      if (!lifecycleAction) return

      // reject / reverse need extra input → dedicated modal
      if (lifecycleAction.needs) {
        setSelectedAction({
          bill,
          ...lifecycleAction,
        })
        return
      }

      // submit-for-approval → confirm first (starts the signatory approval chain)
      triggerConfirm({
        actionName: lifecycleAction.label,
        variant: 'primary',
        message: `Submit bill ${bill.bill_no} for approval? This starts the signatory approval chain.`,
        onConfirm: () => runLifecycleAction(bill, key, lifecycleAction),
      })
    },
    [runLifecycleAction, triggerConfirm],
  )

  const { columns, actions } = useVendorBillTableConfig({
    canUpdate: can.update,
    actionKey,
    onView: handleViewDetails,
    onEdit: handleEdit,
    onLifecycleAction: handleLifecycleAction,
    onHistory: handleShowRecordHistory,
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
            canAuditViewModel={can.auditViewModel}
            onOpenHistory={modelHistoryModal.show}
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

      <VendorBillEditModal
        show={editModal.open}
        billId={editBillId}
        onHide={closeEditModal}
        onSaved={() => {
          closeEditModal()
          refreshList()
        }}
        showAlert={showAlert}
      />

      <LifecycleActionModal
        action={selectedAction}
        onHide={() => setSelectedAction(null)}
        onDone={() => {
          setSelectedAction(null)
          refreshList()
        }}
        showAlert={showAlert}
        {...VENDOR_BILL_LIFECYCLE_MODAL_PROPS}
      />

      <ActionConfirmModal {...confirmModalProps} />

      {/* Per-record audit trail */}
      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={() => {
          recordHistoryModal.hide()
          setHistoryBill(null)
        }}
        fetchData={() => vendorBillApi.bills.getHistory(historyBill?.id)}
        modelName={`Vendor Bill: ${historyBill?.bill_no || ''}`}
      />

      {/* Model-level audit trail */}
      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={() => vendorBillApi.bills.getHistory()}
        modelName="Vendor Bill"
      />
    </ModuleStateGuard>
  )
}

export default VendorBillPage
