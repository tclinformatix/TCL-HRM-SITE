'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useOpt from '@/hooks/useOpt'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import { toPositiveInt } from '@/utils/query'
import { debitNoteApi } from '../utils/debitNoteApi'
import DebitNoteFilters from './DebitNoteFilters'
import DebitNoteTable from './DebitNoteTable'
import useUtilsOptions from '@/hooks/useUtilsOptions'

const DebitNoteTab = ({ companyId, companyOptions = [], onCompanyChange, showAlert, uiPermissions = {} }) => {
  const searchParams = useSearchParams()
  const router = useRouter()

  const company = companyId
  const pageNo = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), 10), [searchParams])

  const {
    statuses,
    reasons,
  } = useModuleUtils(debitNoteApi.getUtils, {
    statuses: { default: {}, key: 'debit_note_status', deps: ['static'] },
    reasons: { default: {}, key: 'debit_note_reason_type', deps: ['static'] },
  }, { skipMount: true, useParamsObject: true })

  // Paginated, server-searchable filter pickers (debit-note/utils keys)
  const grnField = useUtilsOptions(debitNoteApi.getUtils, 'grn', {
    params: { company_id: company },
    enabled: !!company,
    labelKey: (g) => (g.grn_no ? `${g.grn_no} (Challan: ${g.challan_no || 'N/A'})` : 'N/A'),
  })
  const supplierField = useUtilsOptions(debitNoteApi.getUtils, 'suppliers', {
    params: { company_id: company }, enabled: !!company, labelKey: 'supplier_name',
  })

  // Data List, Pagination, Loading & Fetch using global hook
  const {
    dataList,
    pagination,
    loading,
    fetchList,
  } = useFetchList(debitNoteApi.list, {
    errorMessage: 'Failed to fetch debit note records.',
  })

  const {
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters: handleResetFilters,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: onCompanyChange,
    filterKeys: ['status', 'grn', 'supplier', 'reason_type'],
    urlCompanyKey: 'company_id',
  })

  const recordActions = useRecordActions({
    modelName: 'Procurement Debit Note',
    basePath: '/inventory-management/debit-note',
    selectedCompany: company,
    urlCompanyKey: 'company_id',
    historyApiFn: debitNoteApi.getHistory,
    modelHistoryApiFn: debitNoteApi.getModelHistory,
  })

  const resolvedCan = useMemo(
    () => ({
      auditView: uiPermissions.canAuditView ?? false,
      auditViewModel: uiPermissions.canAuditViewModel ?? false,
      view: uiPermissions.canView ?? true,
    }),
    [uiPermissions]
  )

  // Fetch list on filter or pagination change
  useEffect(() => {
    if (company) {
      fetchList(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchList])

  // Map dropdown values using useOpt hook
  const statusOptions = useOpt(statuses)
  const reasonOptions = useOpt(reasons)
  const grnOptions = grnField.options
  const supplierOptions = supplierField.options

  return (
    <div>
      <DebitNoteFilters
        company={company}
        companyOptions={companyOptions}
        onCompanyChange={handleCompanyChange}
        grn={activeFilters.grn || ''}
        grnOptions={grnOptions}
        grnDropdown={grnField.dropdownProps}
        supplier={activeFilters.supplier || ''}
        supplierOptions={supplierOptions}
        supplierDropdown={supplierField.dropdownProps}
        reasonType={activeFilters.reason_type || ''}
        reasonOptions={reasonOptions}
        status={activeFilters.status || ''}
        statusOptions={statusOptions}
        handleFilterChange={handleFilterChange}
        handleResetFilters={handleResetFilters}
        activeFilterCount={activeFilterCount}
        canAuditViewModel={resolvedCan.auditViewModel}
        onOpenHistory={recordActions.modelHistoryModal.show}
      />

      {!company && (
        <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
          <span>Select a company to view and manage its debit notes.</span>
        </div>
      )}

      <DebitNoteTable
        dataList={dataList}
        loading={loading}
        emptyText={company ? 'No debit notes found matching filters.' : 'Select a company to load debit notes.'}
        onView={recordActions.handleView}
        onHistory={recordActions.recordHistoryModal.show}
        can={resolvedCan}
        pagination={pagination}
        pageNo={pageNo}
        pageSize={pageSize}
        patchUrl={patchUrl}
        searchText={searchText}
        setSearchText={setSearchText}
        company={company}
      />

      {/* Reusable Action Modals (Delete / History / Model History) */}
      <ModuleActionModals recordActions={recordActions} />
    </div>
  )
}

export default DebitNoteTab
