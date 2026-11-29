'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Row, Col, Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import SmartTableSection from '@/components/table/SmartTableSection'
import useFetchList from '@/hooks/useFetchList'
import useModuleFilters from '@/hooks/useModuleFilters'
import useOpt from '@/hooks/useOpt'
import { toPositiveInt } from '@/utils/query'
import { glReconciliationApi } from '../utils/glReconciliationApi'
import { useReconciliationTableConfig } from '../hooks/useReconciliationTableConfig'
import CreateReconciliationModal from './CreateReconciliationModal'

const ReconciliationListTab = ({
  companyId,
  companyOptions = [],
  onCompanyChange,
  periods = [], periodDropdown = {},
  statuses = {},
  uiPermissions = {},
  showCreate,
  onCreateHandled,
}) => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [showModal, setShowModal] = useState(false)

  const pageNo = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), 10), [searchParams])

  const { dataList, pagination, loading, fetchList } = useFetchList(glReconciliationApi.list, {
    errorMessage: 'Failed to fetch reconciliations.',
  })

  const { searchText, setSearchText, patchUrl, activeFilters, handleFilterChange, handleClearFilters, handleCompanyChange } = useModuleFilters({
    selectedCompany: companyId,
    setSelectedCompany: onCompanyChange,
    filterKeys: ['status', 'period', 'date_from', 'date_to'],
  })

  const refresh = useCallback(() => {
    if (companyId) fetchList(companyId, pageNo, pageSize, activeFilters)
  }, [companyId, pageNo, pageSize, activeFilters, fetchList])

  useEffect(() => {
    refresh()
  }, [refresh])

  // The preview tab's "open a reconciliation" button lives on another tab, so it
  // raises a flag rather than reaching into this component's state.
  useEffect(() => {
    if (showCreate) {
      setShowModal(true)
      onCreateHandled?.()
    }
  }, [showCreate, onCreateHandled])

  const openDetail = useCallback(
    (row) => {
      router.push(`/inventory-management/gl-reconciliation/${row.id}?company=${companyId}`)
    },
    [router, companyId],
  )

  const statusOptions = useOpt(statuses)
  const periodOptions = useOpt(periods, 'id', 'name')
  const { columns, actions, searchPlaceholder } = useReconciliationTableConfig({
    can: uiPermissions,
    onView: openDetail,
  })

  return (
    <div className="px-3 pb-3">
      <div className="d-flex flex-column gap-3">
        <FilterContainer activeFilterCount={Object.values(activeFilters || {}).filter(Boolean).length} appliedFilters={[]} onRemoveFilter={() => {}}>
          <Row className="g-2 align-items-end">
            <Col xs={12} sm={6} md={3} className="d-flex">
              <CompanyFilter
                className="w-100"
                options={companyOptions}
                value={companyId}
                onChange={(e) => handleCompanyChange(e.target.value)}
                placeholder="Select company…"
              />
            </Col>
            <Col xs={12} sm={6} md={3}>
              <UniversalSearchableDropdown
                className="w-100"
                options={statusOptions}
                value={activeFilters?.status || ''}
                label="Status"
                onChange={(e) => handleFilterChange('status', e.target.value)}
                placeholder="All statuses"
                showIcon={false}
              />
            </Col>
            <Col xs={12} sm={6} md={3}>
              <UniversalSearchableDropdown
                className="w-100"
                {...periodDropdown}
                options={periodOptions}
                value={activeFilters?.period || ''}
                label="Period"
                onChange={(e) => handleFilterChange('period', e.target.value)}
                placeholder="All periods"
                showIcon={false}
              />
            </Col>
            <Col xs={12} sm={6} md={3} className="d-flex gap-2">
              <Button variant="soft-secondary" className="rounded-3" onClick={handleClearFilters}>
                Clear
              </Button>
              {uiPermissions?.create && (
                <Button variant="primary" className="rounded-3 flex-grow-1" onClick={() => setShowModal(true)}>
                  <IconifyIcon icon="solar:add-circle-broken" className="fs-16 me-1" />
                  New
                </Button>
              )}
            </Col>
          </Row>
        </FilterContainer>

        {!companyId && (
          <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-1 small d-flex align-items-start">
            <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
            <span>Select a company to view its inventory GL reconciliations.</span>
          </div>
        )}

        <SmartTableSection
          data={dataList}
          columns={columns}
          actions={actions}
          searchPlaceholder={searchPlaceholder}
          pagination={pagination}
          tableLoading={loading}
          searchText={searchText}
          onSearchChange={setSearchText}
          pageSize={pageSize}
          onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
          onPageChange={(p) => patchUrl({ page: String(p) })}
          company={companyId}
          onRowClick={openDetail}
        />
      </div>

      <CreateReconciliationModal
        show={showModal}
        onHide={() => setShowModal(false)}
        companyId={companyId}
        periods={periods}
        periodDropdown={periodDropdown}
        onCreated={(created) => {
          refresh()
          if (created?.id) openDetail(created)
        }}
      />
    </div>
  )
}

export default ReconciliationListTab
