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

const DebitNoteTab = ({ companyId, companyOptions = [], onCompanyChange, showAlert, uiPermissions = {} }) => {
  const searchParams = useSearchParams()
  const router = useRouter()

  const company = companyId
  const pageNo = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), 10), [searchParams])

  const {
    statuses,
    reasons,
    grns,
    suppliers,
  } = useModuleUtils(debitNoteApi.getUtils, {
    statuses: { default: {}, key: 'debit_note_status', deps: [company] },
    reasons: { default: {}, key: 'debit_note_reason_type', deps: [company] },
    grns: { default: [], key: 'grn', deps: [company] },
    suppliers: { default: [], deps: [company] },
  }, { skipMount: true })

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
    historyApiFn: debitNoteApi.getHistory,
    modelHistoryApiFn: debitNoteApi.getModelHistory,
  })

  const can = useMemo(
    () => ({
      canAuditView: uiPermissions.canAuditView ?? false,
      canAuditViewModel: uiPermissions.canAuditViewModel ?? false,
    }),
    [uiPermissions]
  )






  // Fetch list on filter or pagination change
  useEffect(() => {
    if (company) {
      fetchList(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchList])



  const handleRowClick = useCallback((row) => {
    if (!row || !row.id) return
    router.push(`/inventory-management/debit-note/${row.id}?company_id=${company}`)
  }, [router, company])

  // Map dropdown values using useOpt hook
  const statusOptions = useOpt(statuses)
  const reasonOptions = useOpt(reasons)
  const grnOptions = useOpt(grns, 'id', (g) => g.grn_no ? `${g.grn_no} (Challan: ${g.challan_no || 'N/A'})` : 'N/A')
  const supplierOptions = useOpt(suppliers, 'id', 'supplier_name')



  return (
    <div className="p-3">
      <DebitNoteFilters
        company={company}
        companyOptions={companyOptions}
        onCompanyChange={handleCompanyChange}
        grn={activeFilters.grn || ''}
        grnOptions={grnOptions}
        supplier={activeFilters.supplier || ''}
        supplierOptions={supplierOptions}
        reasonType={activeFilters.reason_type || ''}
        reasonOptions={reasonOptions}
        status={activeFilters.status || ''}
        statusOptions={statusOptions}
        handleFilterChange={handleFilterChange}
        handleResetFilters={handleResetFilters}
        activeFilterCount={activeFilterCount}
        canAuditViewModel={can.canAuditViewModel}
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
        onView={handleRowClick}
        onHistory={recordActions.recordHistoryModal.show}
        can={{ auditView: can.canAuditView }}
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
