'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'

import { eftApi } from './utils/eftApi'
import EFTFilterSection from './components/EFTFilterSection'
import { useTableConfig } from './hooks/useTableConfig'
import SmartTableSection from '@/components/table/SmartTableSection'

import EFTGenerateModal from './modals/EFTGenerateModal'
import EFTDetailModal from './modals/EFTDetailModal'
import LifecycleActionModal from '@/components/modals/LifecycleActionModal'

const EFT_LIFECYCLE_MODAL_PROPS = {
  resolveTitle: (act) => `${act.label} · ${act.inst.file_ref || 'EFT file'}`,
  cancelLabel: 'Cancel',
  cancelVariant: 'outline-secondary',
  submitIcon: null,
  errorDisplay: 'toast',
  resolveSubmitVariant: (act) => (act.key === 'reject' ? 'danger' : 'primary'),
  resolveFields: (act) =>
    act.needs === 'reason'
      ? [{ name: 'value', label: 'Reason', type: 'textarea', rows: 3 }]
      : [{ name: 'value', label: 'Settlement reference', type: 'text', placeholder: 'Bank settlement ref' }],
  onSubmit: async (act, values) => {
    if (act.key === 'acknowledge') await eftApi.acknowledge(act.inst.id, values.value)
    else if (act.key === 'settle') await eftApi.settle(act.inst.id, values.value)
    else if (act.key === 'reject') await eftApi.reject(act.inst.id, values.value)
  },
}

const FEATURE_NAME = 'electronic-banking'

const ElectronicBankingPage = () => {
  // 1. Permissions
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // 2. Utils Loader
  const [company, setCompany] = useState('')

  const fetchEftUtils = useCallback(async () => {
    const data = await eftApi.utils()
    if (data && Array.isArray(data.companies)) {
      data.companies = data.companies.flat()
    }
    return data
  }, [])

  const {
    initLoading,
    companies = [],
    eft_status: rawStatuses = {},
    channels = {},
    format: formats = {},
  } = useModuleUtils(
    fetchEftUtils,
    {
      companies: [],
      eft_status: {},
      channels: {},
      format: {},
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company',
      errorMessage: 'Failed to load Electronic Banking options',
    }
  )

  // Options mapping
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusOptions = useOpt(rawStatuses)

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
    filterKeys: ['status'],
    defaultPageSize: 20,
    urlCompanyKey: 'company',
  })

  // 4. Fetch Paginated List
  const fetchEftList = useCallback(async (companyId, size, pageNum, filters) => {
    return eftApi.fetch({
      company_id: companyId,
      status: filters.status || undefined,
      search: filters.search || undefined,
      page: pageNum,
      page_size: size,
    })
  }, [])

  const {
    dataList: itemsList,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchItems,
  } = useFetchList(fetchEftList, {
    errorMessage: 'Failed to fetch Electronic Banking records.',
    mapPagination: (data) => ({
      currentPage: data?.pagination?.current_page || 1,
      totalPage: data?.pagination?.total_pages || 1,
      previousPage: data?.pagination?.previous_page || null,
      nextPage: data?.pagination?.next_page || null,
      totalRecords: data?.pagination?.total_count || 0,
    })
  })

  useEffect(() => {
    if (company && !initLoading) {
      fetchItems(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchItems, initLoading])

  // Modals & Action States
  const [showGenerate, setShowGenerate] = useState(false)
  const [detailId, setDetailId] = useState(null)
  const [action, setAction] = useState(null)
  const [busy, setBusy] = useState(false)

  const recordActions = useRecordActions({
    modelName: 'Electronic Banking',
    selectedCompany: company,
    urlCompanyKey: 'company',
    historyApiFn: eftApi.getHistory,
    modelHistoryApiFn: eftApi.getModelHistory,
    recordLabel: (row) => row?.file_ref || 'EFT File',
    onDeleteSuccess: () => {
      fetchItems(company, pageNo, pageSize, activeFilters)
    },
  })

  const runAction = useCallback(async (inst, act) => {
    if (act.needs) {
      setAction({ inst, ...act })
      return
    }
    try {
      setBusy(true)
      await eftApi[act.key](inst.id)
      showToast('Action completed successfully.', 'success')
      fetchItems(company, pageNo, pageSize, activeFilters)
    } catch (e) {
      showToast(e.message || 'Action failed', 'danger')
    } finally {
      setBusy(false)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchItems])

  const { columns, actions } = useTableConfig({
    canUpdate: can.update,
    canAuditView: can.auditView,
    onView: setDetailId,
    onAction: runAction,
    onHistory: (r) => {
      recordActions.setSelectedRecord(r)
      recordActions.recordHistoryModal.show()
    },
    busy,
  })

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Accounting"
        title="Electronic Banking"
      >
        <PageTitle title="Electronic Banking" />

        <Row>
          <Col xl={12}>
            <EFTFilterSection
              companyId={company}
              onCompanyChange={handleCompanyChange}
              statusFilter={activeFilters.status || ''}
              onStatusChange={(val) => handleFilterChange('status', val)}
              companyOptions={companyOptions}
              statusOptions={statusOptions}
              can={can}
              onGenerateClick={() => setShowGenerate(true)}
              onClearClick={handleClearFilters}
              onHistoryClick={recordActions.modelHistoryModal.show}
            />

            <SmartTableSection
              title="EFT Instructions"
              titleIcon="solar:bill-check-broken"
              company={company}
              data={itemsList}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by File Ref, Settlement Ref, Channel…"
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              onRowClick={(r) => setDetailId(r.id)}
              rowClassName="entity-list-row cursor-pointer"
              emptyText="No EFT Instructions Found."
              selectCompanyText="Select A Company To Load EFT Instructions."
            />
          </Col>
        </Row>

        <EFTGenerateModal
          show={showGenerate}
          companyId={company}
          onHide={() => setShowGenerate(false)}
          onSaved={() => {
            setShowGenerate(false)
            fetchItems(company, pageNo, pageSize, activeFilters)
          }}
          showAlert={(msg, type) => showToast(msg, type)}
          channels={channels}
          formats={formats}
        />

        <EFTDetailModal 
          eftId={detailId} 
          onHide={() => setDetailId(null)} 
          showAlert={(msg, type) => showToast(msg, type)} 
        />

        <LifecycleActionModal
          action={action}
          onHide={() => setAction(null)}
          onDone={() => {
            setAction(null)
            fetchItems(company, pageNo, pageSize, activeFilters)
          }}
          showAlert={(msg, type) => showToast(msg, type)}
          {...EFT_LIFECYCLE_MODAL_PROPS}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default ElectronicBankingPage
