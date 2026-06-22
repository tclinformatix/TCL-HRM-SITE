'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import { toPositiveInt } from '@/utils/query'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import NotFound from '@/app/not-found'
import ErrorPage from '@/app/error'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { qcApi } from './utils/qcApi'
import QcFilters from './components/QcFilters'
import QcTableSection from './components/QcTableSection'
import { useQcTableConfig } from './hooks/useQcTableConfig'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import CreateQcModal from './modals/CreateQcModal'

const QcInspectionPage = () => {
  const [apiError, setApiError] = useState(null)
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'qc-inspection': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'submit'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('qc-inspection', 'view'),
      create: hasPermission('qc-inspection', 'create'),
      update: hasPermission('qc-inspection', 'update'),
      delete: hasPermission('qc-inspection', 'delete'),
      auditView: hasPermission('qc-inspection', 'audit-view'),
      auditViewModel: hasPermission('qc-inspection', 'audit-view-model'),
      submit: hasPermission('qc-inspection', 'submit'),
    }),
    [hasPermission],
  )

  // URL States
  const status = searchParams.get('status') || ''
  const grn = searchParams.get('grn') || ''
  const dateFrom = searchParams.get('date_from') || ''
  const dateTo = searchParams.get('date_to') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  // Data States
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [qcList, setQcList] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)

  // Filter Dropdowns
  const [qcStatuses, setQcStatuses] = useState({})
  const [grns, setGrns] = useState([])
  const [searchText, setSearchText] = useState(searchTextFromUrl)

  const [selectedQc, setSelectedQc] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  // Modals
  const createModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()

  const fetchQcList = useCallback(async (companyId, pageNum, size, filters = {}) => {
    if (!companyId) return
    setTableLoading(true)
    try {
      const data = await qcApi.list(companyId, size, pageNum, filters)
      setQcList(data.results || [])
      setPagination({
        currentPage: data.pagination?.current_page ?? 1,
        totalPage: data.pagination?.total_pages ?? 1,
        previousPage: data.pagination?.has_previous ? pageNum - 1 : null,
        nextPage: data.pagination?.has_next ? pageNum + 1 : null,
        totalRecords: data.pagination?.total_count ?? 0,
      })
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to fetch QC Inspection records.', 'danger')
      }
    } finally {
      setTableLoading(false)
    }
  }, [])

  const loadOptions = useCallback(async (companyId) => {
    if (!companyId) {
      setQcStatuses({})
      setGrns([])
      return
    }

    try {
      const utils = await qcApi.getUtils(companyId)
      setQcStatuses(utils?.qc_inspection_status || {})
      setGrns(Array.isArray(utils?.grn) ? utils.grn : [])
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load options.', 'danger')
      }
    }
  }, [])

  // Load companies and initial state
  useEffect(() => {
    ;(async () => {
      try {
        const data = await qcApi.getUtils()
        const companyList = data.companies || []
        setCompanies(companyList)

        if (companyList.length > 0) {
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          let targetCompanyId = urlCompanyId

          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = companyList[0].id.toString()
          }

          setCompany(targetCompanyId)
          await loadOptions(targetCompanyId)

          if (!urlCompanyId) {
            patchUrl('company', targetCompanyId)
          }
        }
      } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load companies.', 'danger')
      }
      } finally {
        setInitLoading(false)
      }
    })()
  }, [])

  const activeFilters = useMemo(() => {
    const filters = {}
    if (status) filters.status = status
    if (grn) filters.grn = grn
    if (dateFrom) filters.date_from = dateFrom
    if (dateTo) filters.date_to = dateTo
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [status, grn, dateFrom, dateTo, searchTextFromUrl])

  // Fetch list when parameters change
  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchQcList(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchQcList, initLoading])

  // Sync Search state with URL with debounce
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setQcList([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      await loadOptions(id)
      patchUrl({ company: id }, ['status', 'grn', 'date_from', 'date_to', 'search', 'page'])
    },
    [patchUrl, loadOptions],
  )

  const handleFilterChange = useCallback(
    (key, value) => {
      patchUrl({ [key]: value, page: '1' })
    },
    [patchUrl],
  )

  const handleResetFilter = useCallback(async () => {
    setSearchText('')
    patchUrl({}, ['status', 'grn', 'date_from', 'date_to', 'search', 'page'])
  }, [patchUrl])

  // Form Submission for Create QC Inspection
  const handleCreateQc = async (grnId) => {
    setSubmitting(true)
    try {
      const res = await qcApi.create(grnId)
      const qcData = res?.data || res
      showToast('QC Inspection record created successfully.', 'success')
      createModal.hide()
      if (qcData && qcData.id) {
        router.push(`/inventory-management/qc-inspection/${qcData.id}?company=${company}`)
      } else {
        fetchQcList(company, page, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create QC Inspection record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Options arrays constructed via useOpt or useMemo
  const companyOptions = useOpt(companies, 'id', 'company_name')

  const statusOptions = useMemo(() => {
    return Object.entries(qcStatuses || {}).map(([key, value]) => ({
      value: key,
      label: value,
    }))
  }, [qcStatuses])

  const grnOptions = useMemo(() => {
    return grns.map((g) => ({
      value: g.id,
      label: g.grn_no ? `${g.grn_no} (Challan: ${g.challan_no || 'N/A'})` : 'N/A',
    }))
  }, [grns])

  const { columns, actions } = useQcTableConfig({
    can,
    onView: (row) => {
      router.push(`/inventory-management/qc-inspection/${row.id}?company=${company}`)
    },
    onHistory: (row) => {
      setSelectedQc(row)
      recordHistoryModal.show()
    },
  })

    if (apiError) {
    if (apiError.status === 404) {
      return <NotFound />
    }
    if (apiError.status === 500) {
      return (
        <ErrorPage
          error={apiError}
          reset={() => {
            setApiError(null)
            window.location.reload()
          }}
        />
      )
    }
  }

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Inventory Management"
        title="Quality Control Inspection"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="qc-inspection" requiredAction="view">
      <PageTitle subName="Inventory Management" title="Quality Control Inspection" />
      <Row>
        <Col xl={12}>
          <QcFilters
            companyOptions={companyOptions}
            company={company}
            onCompanyChange={handleCompanyChange}
            statusOptions={statusOptions}
            grnOptions={grnOptions}
            filters={{
              status,
              grn,
              date_from: dateFrom,
              date_to: dateTo,
            }}
            onFilterChange={handleFilterChange}
            onClearFilters={handleResetFilter}
            canCreate={can.create}
            onCreateClick={createModal.show}
            canAuditViewModel={can.auditViewModel}
            onOpenHistory={modelHistoryModal.show}
          />

          <QcTableSection
            data={qcList}
            columns={columns}
            actions={actions}
            pagination={pagination}
            tableLoading={tableLoading}
            searchText={searchText}
            onSearchChange={setSearchText}
            pageSize={pageSize}
            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
            onPageChange={(p) => patchUrl({ page: String(p) })}
            company={company}
            onRowClick={(row) => router.push(`/inventory-management/qc-inspection/${row.id}?company=${company}`)}
          />
        </Col>
      </Row>

      <CreateQcModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreateQc}
        grnOptions={grnOptions}
        submitting={submitting}
        initialGrnId={grn}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={qcApi.getModelHistory}
      />

      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={() => {
          recordHistoryModal.hide()
          setSelectedQc(null)
        }}
        fetchData={() => qcApi.getHistory(selectedQc?.id)}
        modelName={`QC Inspection: ${selectedQc?.qc_no}`}
      />
    </PageAccessGuard>
  )
}

export default QcInspectionPage
