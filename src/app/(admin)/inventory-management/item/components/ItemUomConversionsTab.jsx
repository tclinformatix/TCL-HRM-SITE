'use client'

import { useEffect, useMemo, useState } from 'react'
import { CardHeader } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { uomConversionApi } from '@/app/(admin)/inventory-management/uom-conversion/utils/uomConversionApi'
import { useUomConversionTableConfig } from '@/app/(admin)/inventory-management/uom-conversion/hooks/useUomConversionTableConfig'
import { showToast } from '@/utils/toast'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import CreateUomConversionModal from '@/app/(admin)/inventory-management/uom-conversion/modals/CreateUomConversionModal'
import SmartTableSection from '@/components/table/SmartTableSection'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import AccessDeniedView from '@/components/guards/AccessDeniedView'

const ItemUomConversionsTab = ({ companyId, isActive = true }) => {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)

  // 1. Permission checks
  const { loading: permissionsLoading, can } = useModulePermissions('uom-conversion', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // 2. Utils fetch hook for lookup dropdowns
  const {
    initLoading,
    uoms = [],
    conversion_type: conversionTypes = {},
    variable_types: variableTypes = {},
    operator_types: operatorTypes = {},
    allowed_functions: allowedFunctions = {},
  } = useModuleUtils(
    uomConversionApi.getUtils,
    {
      companies: [],
      uoms: { default: [], deps: [companyId] },
      conversion_type: { default: {}, deps: [companyId] },
      variable_types: { default: {}, deps: [companyId] },
      operator_types: { default: {}, deps: [companyId] },
      allowed_functions: { default: [], deps: [companyId] },
    },
    { companyId: companyId, setCompanyId: () => {} }
  )

  // 3. Fetch list hook
  const {
    dataList: conversions,
    pagination,
    loading: tableLoading,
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
  } = useModuleFilters({
    selectedCompany: companyId,
    filterKeys: [],
  })

  // Selection & modal states
  const [selectedConversion, setSelectedConversion] = useState(null)
  const createModal = useModal()
  const deleteConfirmModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()

  // Fetch list whenever company, pagination or active filter parameters change
  useEffect(() => {
    if (isActive && companyId && !initLoading) {
      fetchConversions(companyId, pageNo, pageSize, activeFilters)
    }
  }, [isActive, companyId, pageNo, pageSize, activeFilters, fetchConversions, initLoading])

  // Form Submission for Create UOM Conversion
  const handleCreateConversion = async (data) => {
    setSubmitting(true)
    try {
      const res = await uomConversionApi.create(data)
      showToast('UOM conversion created successfully.', 'success')
      createModal.hide()
      if (res && res.id) {
        router.push(`/inventory-management/uom-conversion/${res.id}?company=${companyId}`)
      } else {
        fetchConversions(companyId, pageNo, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create UOM conversion.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Delete UOM conversion confirmation
  const handleDeleteConversion = async () => {
    if (!selectedConversion?.id) return
    setSubmitting(true)
    try {
      await uomConversionApi.delete(selectedConversion.id)
      showToast('UOM conversion deleted successfully.', 'success')
      deleteConfirmModal.hide()
      setSelectedConversion(null)
      fetchConversions(companyId, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to delete UOM conversion.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Option lists constructed using hooks/memos
  const uomOptions = useOpt(uoms, 'id', (u) => `${u.name} (${u.symbol})`)
  const conversionTypeOptions = useMemo(() => {
    return Object.entries(conversionTypes || {}).map(([value, label]) => ({
      value,
      label,
    }))
  }, [conversionTypes])

  const { columns, actions } = useUomConversionTableConfig({
    can,
    onView: (row) => {
      router.push(`/inventory-management/uom-conversion/${row.id}?company=${companyId}`)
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

  if (permissionsLoading || initLoading) {
    return (
      <div className="p-4 text-center">
        <span className="spinner-border spinner-border-sm me-2" role="status" />
        Checking UOM Conversion Permissions...
      </div>
    )
  }

  if (!can.view) {
    return <AccessDeniedView tabName="UOM Conversion" onBack={() => {}} />
  }

  return (
    <>
      <CardHeader className="py-2 border-bottom d-flex align-items-center justify-content-between bg-light-subtle">
        <h6 className="mb-0 text-muted fs-13">UOM Conversion</h6>
        <div className="d-flex align-items-center gap-2">
          {can.create && (
            <AppButton
              variant="soft-primary"
              size="sm"
              onClick={createModal.show}
              className="d-inline-flex align-items-center gap-1"
              style={{ height: 32 }}
              disabled={!companyId}>
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
              Create UOM Conversion
            </AppButton>
          )}
          {can.auditViewModel && (
            <AppButton
              variant="soft-secondary"
              size="sm"
              onClick={modelHistoryModal.show}
              className="d-inline-flex align-items-center gap-1"
              style={{ height: 32 }}
              disabled={!companyId}>
              <IconifyIcon icon="solar:history-broken" className="fs-16" />
              History
            </AppButton>
          )}
        </div>
      </CardHeader>

      <SmartTableSection
        data={conversions}
        columns={columns}
        actions={actions}
        pagination={pagination}
        tableLoading={tableLoading}
        pageSize={pageSize}
        onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
        onPageChange={(p) => patchUrl({ page: String(p) })}
        company={companyId}
        onRowClick={(row) => router.push(`/inventory-management/uom-conversion/${row.id}?company=${companyId}`)}
        emptyText="No UOM Conversions Found."
        selectCompanyText="No Company Selected."
      />

      <CreateUomConversionModal
        show={createModal.open}
        onHide={createModal.hide}
        onSubmit={handleCreateConversion}
        company={companyId}
        uomOptions={uomOptions}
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
    </>
  )
}

export default ItemUomConversionsTab
