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
import { uomConversionApi } from './utils/uomConversionApi'
import UomConversionFilters from './components/UomConversionFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useUomConversionTableConfig } from './hooks/useUomConversionTableConfig'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModuleUtils from '@/hooks/useModuleUtils'
import useUtilsOptions from '@/hooks/useUtilsOptions'
import CreateUomConversionModal from './modals/CreateUomConversionModal'

const UomConversionPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [submitting, setSubmitting] = useState(false)

  // 1. Permission checks
  const { loading: permissionsLoading, can } = useModulePermissions('uom-conversion', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // Selected company state
  const [company, setCompany] = useState(() => searchParams.get('company') || '')

  // 2. Utils fetch hook for lookup dropdowns
  const {
    initLoading,
    refetch: refetchUtils,
    companies = [],
    conversionTypes = {},
    variableTypes = {},
    operatorTypes = {},
    allowedFunctions = {},
  } = useModuleUtils(
    uomConversionApi.getUtils,
    {
      companies: [],
      conversionTypes: { default: {}, key: 'conversion_type' },
      variableTypes: { default: {}, key: 'variable_types' },
      operatorTypes: { default: {}, key: 'operator_types' },
      allowedFunctions: { default: {}, key: 'allowed_functions' },
    },
    { companyId: company, setCompanyId: setCompany, useParamsObject: true }
  )

  // Paginated, server-searchable UOM picker (MetadataBuilder `uom` key)
  const uomField = useUtilsOptions(uomConversionApi.getUtils, 'uom', {
    params: { company_id: company },
    enabled: !!company,
    labelKey: (u) => (u.symbol ? `${u.name} (${u.symbol})` : u.name),
  })

  // 3. Fetch list hook
  const {
    dataList: conversions,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchConversions,
  } = useFetchList(uomConversionApi.list, {
    errorMessage: 'Failed to fetch UOM conversions.',
  })

  // 4. URL filters sync hook
  const {
    pageNo,
    pageSize,
    patchUrl,
    activeFilters,
    handleFilterChange,
    handleClearFilters: handleResetFilter,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: ['from_uom', 'to_uom'],
  })

  // Selection & modal states
  const [selectedConversion, setSelectedConversion] = useState(null)
  const createModal = useModal()
  const deleteConfirmModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()

  // Fetch list whenever company, pagination or active filter parameters change
  useEffect(() => {
    if (company && !initLoading) {
      fetchConversions(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchConversions, initLoading])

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
        fetchConversions(company, pageNo, pageSize, activeFilters)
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
      fetchConversions(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to delete UOM conversion.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Options arrays constructed via useOpt
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const uomOptions = uomField.options
  const conversionTypeOptions = useMemo(() => {
    return Object.entries(conversionTypes).map(([key, val]) => ({
      value: key,
      label: val,
    }))
  }, [conversionTypes])

  const { columns, actions } = useUomConversionTableConfig({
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

  return (
    <PageAccessGuard featureName="uom-conversion" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Inventory Management"
        title="UOM Conversion"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="UOM Conversion Management" />
        <Row>
          <Col xl={12}>
            <UomConversionFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              uomOptions={uomOptions}
              uomDropdown={uomField.dropdownProps}
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              onClearFilters={handleResetFilter}
              canCreate={can.create}
              onCreateClick={createModal.show}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={modelHistoryModal.show}
            />

            <SmartTableSection
              data={conversions}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              company={company}
              onRowClick={(row) => router.push(`/inventory-management/uom-conversion/${row.id}?company=${company}`)}
              emptyText="No UOM Conversions Found."
              selectCompanyText="Select A Company To Load UOM Conversions."
            />
          </Col>
        </Row>

        <CreateUomConversionModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreateConversion}
          company={company}
          uomOptions={uomOptions}
          uomDropdown={uomField.dropdownProps}
          uomLookup={uomField.optionOf}
          conversionTypeOptions={conversionTypeOptions}
          variableTypes={variableTypes}
          operatorTypes={operatorTypes}
          allowedFunctions={allowedFunctions}
          submitting={submitting}
          initialFilters={activeFilters}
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
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default UomConversionPage
