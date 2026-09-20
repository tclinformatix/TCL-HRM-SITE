'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import SmartTableSection from '@/components/table/SmartTableSection'
import FilterContainer from '@/components/ui/FilterContainer'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import CompanyFilter from '@/components/ui/CompanyFilter'
import StatusBadge from '@/components/ui/StatusBadge'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { formatAmount as fmt } from '@/utils/numberFormatter'
import AdjustmentModal from './modals/AdjustmentModal'
import { vendorAdjustmentApi, ADJUSTMENT_STATUSES, ADJUSTMENT_STATUS_COLORS } from './utils/vendorAdjustmentApi'

const FEATURE_NAME = 'vendor-adjustment'

/**
 * Vendor Adjustments — advances paid before billing (and credits a supplier owes back) used against
 * their posted bills. System-suggested drafts appear here when a bill posts and the supplier holds
 * usable advances; Accounts reviews, submits, approves and posts them (maker-checker).
 */
const VendorAdjustmentPage = () => {
  const router = useRouter()
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, ['view', 'create'])

  const [company, setCompany] = useState('')
  const fetchCompanies = useCallback(async () => {
    const res = await vendorAdjustmentApi.lookups.companies()
    return { companies: (res?.results || []).map((c) => ({ id: c.id, company_name: c.label })) }
  }, [])
  const { initLoading, companies = [] } = useModuleUtils(fetchCompanies, { companies: [] }, {
    companyId: company, setCompanyId: setCompany, urlKey: 'company', errorMessage: 'Failed to load companies',
  })
  const companyOptions = useOpt(companies, 'id', 'company_name')

  const {
    pageNo, pageSize, searchText, setSearchText, patchUrl,
    activeFilters, activeFilterCount, handleFilterChange, handleClearFilters, handleCompanyChange,
  } = useModuleFilters({ selectedCompany: company, setSelectedCompany: setCompany, filterKeys: ['status'], defaultPageSize: 20 })

  const fetchListFn = useCallback((companyId, size, pageNum, filters) => vendorAdjustmentApi.adjustments.fetch({
    company: companyId, status: filters?.status || undefined, page: pageNum, pageSize: size,
  }), [])
  const { dataList, pagination, loading: tableLoading, apiError, setApiError, fetchList } =
    useFetchList(fetchListFn, { errorMessage: 'Failed to fetch vendor adjustments.' })

  useEffect(() => {
    if (company && !initLoading) fetchList(company, pageNo, pageSize, activeFilters)
  }, [company, pageNo, pageSize, activeFilters, fetchList, initLoading])

  const createModal = useModal()

  const columns = useMemo(() => [
    { key: 'adjustment_no', label: 'Adjustment No', copyable: true, underlineOnHover: true,
      render: (v, r) => <span className="fw-semibold">{v}{r.is_system_suggested && <Badge bg="info" className="ms-1">Suggested</Badge>}</span> },
    { key: 'supplier_name', label: 'Supplier' },
    { key: 'adjustment_date', label: 'Date' },
    { key: 'total_amount', label: 'Credit used', align: 'end', render: (v) => <span className="fw-semibold">{fmt(v)}</span> },
    { key: 'status', label: 'Status', render: (v, r) => <StatusBadge value={v} status_display={r.status_display} variant={ADJUSTMENT_STATUS_COLORS[v]} /> },
  ], [])

  const rows = useMemo(() => {
    const q = (searchText || '').trim().toLowerCase()
    return q ? dataList.filter((r) => [r.adjustment_no, r.supplier_name].some((v) => v?.toLowerCase?.().includes(q))) : dataList
  }, [dataList, searchText])

  const applied = activeFilters.status ? [{ key: 'status', label: 'Status', value: activeFilters.status }] : []

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard apiError={apiError} setApiError={setApiError} initLoading={permissionsLoading || initLoading}
        subName="Procurement" title="Vendor Adjustments">
        <PageTitle title="Vendor Adjustments" />
        <Row>
          <Col xl={12}>
            <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={applied}
              onRemoveFilter={(key) => handleFilterChange(key, '')}>
              <Row className="g-2 align-items-end">
                <Col md={4} className="d-flex">
                  <CompanyFilter options={companyOptions} value={company || ''}
                    onChange={(e) => handleCompanyChange(e.target.value)} placeholder="Select company" />
                </Col>
                <Col md={3}>
                  <UniversalSearchableDropdown label="Status" name="status" value={activeFilters.status || ''}
                    options={ADJUSTMENT_STATUSES} onChange={(e) => handleFilterChange('status', e.target.value)}
                    placeholder="All statuses" disabled={!company} showIcon={false} />
                </Col>
              </Row>
              <Row className="mt-2"><Col xs={12}>
                <FilterActionButtons showCreate={can.create} onCreate={createModal.show} createLabel="New Adjustment"
                  createDisabled={!company} showReset onReset={handleClearFilters} resetDisabled={activeFilterCount === 0} />
              </Col></Row>
            </FilterContainer>

            <div className="mb-3 border rounded p-2 bg-light d-flex align-items-center">
              <IconifyIcon icon="solar:info-circle-broken" className="me-2 text-muted fs-18" />
              <small className="text-muted">
                An adjustment settles a supplier&apos;s posted bills from the advances you paid them (or credits they owe you).
                When a bill posts and the supplier holds usable advances, a draft is suggested here automatically.
              </small>
            </div>

            <SmartTableSection title="Vendor Adjustments" titleIcon="solar:transfer-horizontal-broken" company={company}
              data={rows} columns={columns} actions={[]} can={{ view: can.view }} pagination={pagination}
              tableLoading={tableLoading} searchPlaceholder="Search by adjustment no, supplier…"
              searchText={searchText} onSearchChange={setSearchText}
              onPageChange={(p) => patchUrl({ page: String(p) })} pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onRowClick={(row) => router.push(`/procurement-management/vendor-adjustment/${row.id}?company=${company}`)}
              emptyText="No vendor adjustments." selectCompanyText="Select a company to view vendor adjustments." />
          </Col>
        </Row>

        <AdjustmentModal show={createModal.open} companyId={company} onHide={createModal.hide}
          onSaved={(saved) => {
            createModal.hide()
            showToast('Adjustment drafted.', 'success')
            if (saved?.id) router.push(`/procurement-management/vendor-adjustment/${saved.id}?company=${company}`)
            else fetchList(company, pageNo, pageSize, activeFilters)
          }} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default VendorAdjustmentPage
