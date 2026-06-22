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
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { uomConversionApi } from './utils/uomConversionApi'
import UomConversionFilters from './components/UomConversionFilters'
import UomConversionTableSection from './components/UomConversionTableSection'
import { useUomConversionTableConfig } from './hooks/useUomConversionTableConfig'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import CreateUomConversionModal from './modals/CreateUomConversionModal'

const UomConversionPage = () => {
  const [apiError, setApiError] = useState(null)
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'uom-conversion': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('uom-conversion', 'view'),
      create: hasPermission('uom-conversion', 'create'),
      update: hasPermission('uom-conversion', 'update'),
      delete: hasPermission('uom-conversion', 'delete'),
      auditView: hasPermission('uom-conversion', 'audit-view'),
      auditViewModel: hasPermission('uom-conversion', 'audit-view-model'),
    }),
    [hasPermission],
  )

  const fromUom = searchParams.get('from_uom') || ''
  const toUom = searchParams.get('to_uom') || ''
  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [uoms, setUoms] = useState([])
  const [conversionTypes, setConversionTypes] = useState({})
  const [variableTypes, setVariableTypes] = useState({})
  const [operatorTypes, setOperatorTypes] = useState({})
  const [allowedFunctions, setAllowedFunctions] = useState({})
  const [conversions, setConversions] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)

  const [selectedConversion, setSelectedConversion] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const createModal = useModal()
  const deleteConfirmModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()

  const fetchConversions = useCallback(async (companyId, pageNum, size, filters = {}) => {
    if (!companyId) return
    setTableLoading(true)
    try {
      const data = await uomConversionApi.list(companyId, size, pageNum, filters)
      setConversions(data.results || [])
      setPagination({
        currentPage: data.current_page ?? 1,
        totalPage: data.total_pages ?? 1,
        previousPage: data.previous,
        nextPage: data.next,
        totalRecords: data.count ?? 0,
      })
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to fetch UOM conversions.', 'danger')
      }
    } finally {
      setTableLoading(false)
    }
  }, [])

  const loadOptions = useCallback(async (companyId) => {
    if (!companyId) {
      setUoms([])
      setConversionTypes({})
      setVariableTypes({})
      setOperatorTypes({})
      setAllowedFunctions({})
      return
    }

    try {
      const data = await uomConversionApi.getUtils(companyId)
      setUoms(Array.isArray(data?.uom) ? data.uom : [])
      setConversionTypes(data?.conversion_type || {})
      setVariableTypes(data?.variable_types || {})
      setOperatorTypes(data?.operator_types || {})
      setAllowedFunctions(data?.allowed_functions || {})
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
        const data = await uomConversionApi.getUtils()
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
    if (fromUom) filters.from_uom = fromUom
    if (toUom) filters.to_uom = toUom
    return filters
  }, [fromUom, toUom])

  // Fetch list with debouncing when parameters change
  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchConversions(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchConversions, initLoading])

  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setConversions([])
      setPagination(EMPTY_PAGINATION)
      await loadOptions(id)
      patchUrl({ company: id }, ['from_uom', 'to_uom', 'page'])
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
    patchUrl({}, ['from_uom', 'to_uom', 'page'])
  }, [patchUrl])

  // Form Submission for Create UOM Conversion
  const handleCreateConversion = async (data) => {
    setSubmitting(true)
    try {
      const res = await uomConversionApi.create(data)
      showToast('UOM Conversion created successfully.', 'success')
      createModal.hide()
      if (res && res.id) {
        router.push(`/inventory-management/uom-conversion/${res.id}?company=${company}`)
      } else {
        fetchConversions(company, page, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create UOM conversion.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Delete UOM Conversion confirmation
  const handleDeleteConversion = async () => {
    if (!selectedConversion?.id) return
    setSubmitting(true)
    try {
      await uomConversionApi.delete(selectedConversion.id)
      showToast('UOM Conversion deleted successfully.', 'success')
      deleteConfirmModal.hide()
      setSelectedConversion(null)
      fetchConversions(company, page, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to delete UOM conversion.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Options arrays constructed via useOpt
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const uomOptions = useOpt(uoms, 'id', (u) => (u.symbol ? `${u.name} (${u.symbol})` : u.name))
  const conversionTypeOptions = useMemo(() => {
    return Object.entries(conversionTypes).map(([key, val]) => ({
      value: key,
      label: val,
    }))
  }, [conversionTypes])

  const { columns, actions } = useUomConversionTableConfig({
    can,
    onView: (row) => {
      router.push(`/inventory-management/uom-conversion/${row.id}?company=${company}`)
    },
    onHistory: (row) => {
      setSelectedConversion(row)
      recordHistoryModal.show()
    },
    onDelete: (row) => {
      setSelectedConversion(row)
      deleteConfirmModal.show()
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
        title="UOM Conversion"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="bin-location" requiredAction="view">
      <PageTitle subName="Inventory Management" title="UOM Conversion Management" />
      <Row>
        <Col xl={12}>
          <UomConversionFilters
            companyOptions={companyOptions}
            company={company}
            onCompanyChange={handleCompanyChange}
            uomOptions={uomOptions}
            filters={{
              from_uom: fromUom,
              to_uom: toUom,
            }}
            onFilterChange={handleFilterChange}
            onClearFilters={handleResetFilter}
            canCreate={can.create}
            onCreateClick={createModal.show}
            canAuditViewModel={can.auditViewModel}
            onOpenHistory={modelHistoryModal.show}
          />

          <UomConversionTableSection
            data={conversions}
            columns={columns}
            actions={actions}
            pagination={pagination}
            tableLoading={tableLoading}
            pageSize={pageSize}
            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
            onPageChange={(p) => patchUrl({ page: String(p) })}
            company={company}
            onRowClick={(row) => router.push(`/inventory-management/uom-conversion/${row.id}?company=${company}`)}
          />
        </Col>
      </Row>

      <CreateUomConversionModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreateConversion}
        company={company}
        uomOptions={uomOptions}
        conversionTypeOptions={conversionTypeOptions}
        variableTypes={variableTypes}
        operatorTypes={operatorTypes}
        allowedFunctions={allowedFunctions}
        submitting={submitting}
        initialFilters={{
          from_uom: fromUom,
          to_uom: toUom,
        }}
      />

      <ActionConfirmModal
        show={deleteConfirmModal.open}
        onHide={() => {
          deleteConfirmModal.hide()
          setSelectedConversion(null)
        }}
        onConfirm={handleDeleteConversion}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="Are you sure you want to delete this UOM conversion?"
        itemName={selectedConversion ? `${selectedConversion.from_uom_name} to ${selectedConversion.to_uom_name}` : ''}
        submitting={submitting}
      />

      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={uomConversionApi.getModelHistory}
      />

      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={() => {
          recordHistoryModal.hide()
          setSelectedConversion(null)
        }}
        fetchData={() => uomConversionApi.getHistory(selectedConversion?.id)}
        modelName={selectedConversion ? `UOM Conversion: ${selectedConversion.from_uom_name} to ${selectedConversion.to_uom_name}` : ''}
      />
    </PageAccessGuard>
  )
}

export default UomConversionPage
