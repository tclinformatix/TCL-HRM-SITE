'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useRouter } from 'next/navigation'

import { voucherApi, voucherUtilsApi } from './utils/voucherApi'
import JournalEntryModal from './modals/JournalEntryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import { useModal } from '@/hooks/useModalView'
import { useVoucherTableConfig } from './hooks/useVoucherTableConfig'
import VoucherFilters from './components/VoucherFilters'

import { useModulePermissions } from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { openPdfPreview } from '@/utils/openPdfPreview'
import SmartTableSection from '@/components/table/SmartTableSection'

const FEATURE_NAME = 'voucher-management'

const JournalManagementPage = () => {
  const router = useRouter()

  // 1. Permissions
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'approve', 'reject', 'override', 'export', 'submit', 'resubmit'
  ])

  // 2. Utils Loader
  const [company, setCompany] = useState('')

  const fetchVoucherUtils = useCallback(async (companyId) => {
    const data = await voucherUtilsApi.getJournalUtils()
    if (data && Array.isArray(data.companies)) {
      data.companies = data.companies.flat()
    }
    
    let journalsList = []
    if (companyId) {
      try {
        const currencyData = await voucherUtilsApi.getCompanyCurrencies(companyId)
        journalsList = Array.isArray(currencyData.company_journals) ? currencyData.company_journals : []
      } catch (err) {
        // ignore
      }
    }
    
    return {
      companies: data.companies || [],
      // `journal_entry_status_options` is the {value,label} form. The older
      // `journal_entry_statuses` is labels only and worked because upper-casing a label
      // happens to land on its value — true for every status today and for none that
      // contains a space. Kept as the fallback for an older backend.
      statuses: data.journal_entry_status_options
        || (data.journal_entry_statuses || []).map((s) => ({ value: String(s).toUpperCase(), label: s })),
      journals: journalsList,
    }
  }, [])

  const {
    initLoading,
    companies = [],
    statuses = [],
    journals = [],
  } = useModuleUtils(
    fetchVoucherUtils,
    {
      companies: [],
      statuses: [],
      journals: {
        default: [],
        deps: [company],
      },
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company',
      errorMessage: 'Failed to load Voucher options',
    }
  )

  // Options mapping
  const companyOptions = useOpt(companies, 'id', 'company_name')
  // 'All' is not an option any more: clearing the multi-select is what "all" means, and
  // leaving it in would let someone pick 'All' alongside 'Draft'.
  const statusOptions = useOpt(
    (statuses || []).filter((s) => String(s?.value ?? s).toUpperCase() !== 'ALL'),
    'value',
    'label',
  )
  const journalOptions = useOpt(journals, 'id', (j) => `${j.name} (${j.code})`)

  // 3. Filters Setup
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
    filterKeys: ['status', 'journal_id', 'start_date', 'end_date', 'is_system_generated'],
    defaultPageSize: 20,
    urlCompanyKey: 'company',
  })

  // 4. Fetch Paginated List
  const fetchVouchersList = useCallback(async (companyId, size, pageNum, filters) => {
    return voucherApi.getAll(companyId, {
      ...filters,
      pageNo: pageNum,
      pageSize: size,
    })
  }, [])

  const {
    dataList: itemsList,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchItems,
  } = useFetchList(fetchVouchersList, {
    errorMessage: 'Failed to fetch voucher entries.',
  })

  // 4a. What this user may do here, and what the list should therefore open on.
  //
  // A submitter wants the drafts they still have to send; someone who posts wants what is
  // waiting on them plus what has come back off the ledger. Opening both on the same
  // unfiltered list makes each of them scroll past the other's work. There is no "post"
  // permission to read — posting power is being a signatory on the company's voucher chain,
  // which only the backend can answer.
  const [workflowRole, setWorkflowRole] = useState(null)
  // Seeded once per company. Without this, clearing the status filter would immediately
  // re-apply the default and the filter could never be emptied.
  const seededFor = useRef(null)

  useEffect(() => {
    if (!company) return
    let cancelled = false
    voucherApi
      .getWorkflowRole(company)
      .then((role) => { if (!cancelled) setWorkflowRole(role) })
      // A failure here costs a default, not the page.
      .catch(() => { if (!cancelled) setWorkflowRole(null) })
    return () => { cancelled = true }
  }, [company])

  useEffect(() => {
    if (!company || initLoading || !workflowRole) return
    if (seededFor.current === company) return
    seededFor.current = company
    // Only when the URL is not already saying something. A link someone shared, or a filter
    // they set, always wins over the default.
    if (activeFilters.status) return
    const defaults = workflowRole.default_statuses || []
    if (defaults.length) handleFilterChange('status', defaults.join(','))
  }, [company, initLoading, workflowRole, activeFilters.status, handleFilterChange])

  useEffect(() => {
    if (company && !initLoading) {
      fetchItems(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchItems, initLoading])

  // Modals & Record Actions Setup
  const entryModal = useModal()
  const submitModal = useModal()
  const resubmitModal = useModal()

  const [modalMode, setModalMode] = useState('create')
  const [submitting, setSubmitting] = useState(false)
  const [exportingId, setExportingId] = useState(null)

  const recordActions = useRecordActions({
    modelName: 'Voucher Entry',
    selectedCompany: company,
    urlCompanyKey: 'company',
    deleteApiFn: voucherApi.delete,
    historyApiFn: voucherApi.getHistory,
    modelHistoryApiFn: voucherApi.getHistory,
    recordLabel: (row) => row?.doc_no || 'Voucher Entry',
    onDeleteSuccess: () => {
      fetchItems(company, pageNo, pageSize, activeFilters)
    },
  })

  const loadEntryDetails = useCallback(async (entryId) => {
    try {
      const details = await voucherApi.get(entryId)
      recordActions.setSelectedRecord(details)
    } catch (err) {
      showToast(err.message || 'Failed to load entry details', 'danger')
    }
  }, [recordActions])

  const openModal = useCallback((mode, row = null) => {
    setModalMode(mode)
    if (row) {
      recordActions.setSelectedRecord(row)
      loadEntryDetails(row.id)
    } else {
      recordActions.setSelectedRecord(null)
    }
    entryModal.show()
  }, [entryModal, recordActions, loadEntryDetails])

  const handleSave = async (data) => {
    setSubmitting(true)
    try {
      if (modalMode === 'create') {
        const newVoucher = await voucherApi.create(data)
        if (newVoucher?.id) {
          router.replace(`/accounting/voucher-details/${newVoucher.id}/?comp=${company}`)
        }
        showToast('Voucher entry created successfully.')
      } else {
        await voucherApi.update(recordActions.selectedRecord.id, data)
        showToast('Voucher entry updated successfully.')
      }
      entryModal.hide()
      fetchItems(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to save voucher entry', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleAction = useCallback(async (action) => {
    const selectedRecord = recordActions.selectedRecord
    if (!selectedRecord) return

    const apiCall = {
      submit: () => voucherApi.submitJournal(selectedRecord.id),
      resubmit: () => voucherApi.resubmit(selectedRecord.id),
    }[action]
    const label = {
      submit: 'posted',
      resubmit: 'resubmitted',
    }[action]

    setSubmitting(true)
    try {
      await apiCall()
      showToast(`Voucher entry ${label} successfully.`, 'success')
      fetchItems(company, pageNo, pageSize, activeFilters)
      submitModal.hide()
      resubmitModal.hide()
      recordActions.setSelectedRecord(null)
    } catch (err) {
      showToast(err.message || `Failed to ${action} voucher entry`, 'danger')
    } finally {
      setSubmitting(false)
    }
  }, [company, pageNo, pageSize, activeFilters, recordActions, submitModal, resubmitModal, fetchItems])

  const handleExport = (vou) => {
    if (!vou) return
    setExportingId(vou.id)
    try {
      openPdfPreview({
        source: voucherApi.pdfPreviewSource,
        id: vou.id,
      })
      showToast('Voucher report opened in a new tab.', 'success')
    } catch (error) {
      showToast(error?.message || 'Failed to export voucher', 'danger')
    } finally {
      setExportingId(null)
    }
  }

  const handleRecordClick = useCallback((entryId, companyId) => {
    window.open(`/accounting/voucher-details/${entryId}/?comp=${companyId}`, '_blank')
  }, [])

  const { columns, actions } = useVoucherTableConfig({
    canExport: can.export,
    exportingId,
    onView: useCallback((row) => handleRecordClick(row.id, company), [handleRecordClick, company]),
    onDelete: recordActions.deleteConfirmModal.show,
    onExport: handleExport,
    onHistory: recordActions.recordHistoryModal.show,
  })

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Accounting"
        title="Voucher Management"
      >
        <PageTitle title="Voucher Management" />

        <Row>
          <Col xl={12}>
            <VoucherFilters
              company={company}
              companyOptions={companyOptions}
              onCompanyChange={handleCompanyChange}
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              journalOptions={journalOptions}
              statusOptions={statusOptions}
              onResetFilter={handleClearFilters}
              canResetFilter={activeFilterCount > 0 || !!searchText}
              canCreate={can.create}
              onCreateClick={() => openModal('create')}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            {/* ── Info Banner ─────────────────────────────────────── */}
            <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-center animate__animated animate__fadeIn">
              <IconifyIcon icon="solar:info-circle-broken" className="me-2 fs-16 flex-shrink-0" />
              <span>
                Click on a voucher entry to view its lines & details. Use the filters to narrow down entries by company, voucher, date, or status. You can also search by document number or voucher name.
              </span>
            </div>

            <SmartTableSection
              title="All Vouchers"
              titleIcon="solar:clipboard-list-broken"
              company={company}
              data={itemsList}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by Doc No, Voucher Name…"
              searchText={searchText}
              onSearchChange={setSearchText}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              pageSize={pageSize}
              onPageSizeChange={(size) =>
                patchUrl({
                  page_size: String(size),
                  page: '1',
                })
              }
              onRowClick={(r) => handleRecordClick(r.id, company)}
              rowClassName="entity-list-row cursor-pointer"
              emptyText="No Voucher Entries Found."
              selectCompanyText="Select A Company To Load Voucher Entries."
            />
          </Col>
        </Row>

        {/* ── Modals ────────────────────────────────────────────── */}
        <JournalEntryModal
          show={entryModal.open}
          mode={modalMode}
          entry={recordActions.selectedRecord}
          companies={companies}
          companiesLoading={initLoading}
          onHide={() => {
            entryModal.hide()
            recordActions.setSelectedRecord(null)
          }}
          selectedComp={company}
          onSave={handleSave}
          submitting={submitting}
        />

        {(submitModal.open || resubmitModal.open) && (
          <ActionConfirmModal
            show={submitModal.open || resubmitModal.open}
            onHide={() => {
              submitModal.hide()
              resubmitModal.hide()
            }}
            onConfirm={() => handleAction(submitModal.open ? 'submit' : 'resubmit')}
            itemName={recordActions.selectedRecord?.doc_no || 'DRAFT'}
            message={submitModal.open ? `Post voucher "${recordActions.selectedRecord?.doc_no || 'DRAFT'}"?` : `Resubmit voucher "${recordActions.selectedRecord?.doc_no || 'DRAFT'}"?`}
          />
        )}

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default JournalManagementPage
