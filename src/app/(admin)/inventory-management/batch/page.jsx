'use client'

import { useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import { batchApi } from './utils/batchApi'
import BatchFilters from './components/BatchFilters'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import BatchManager from './components/BatchManager'

const BatchPage = () => {
  const searchParams = useSearchParams()

  // 1. Permission checks
  const { loading: permissionsLoading, can } = useModulePermissions('batch', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // Selected company state
  const [company, setCompany] = useState(() => searchParams.get('company') || '')

  // 2. Utils fetch hook for lookup dropdowns (loads companies and items)
  const {
    initLoading,
    companies = [],
    items = [],
  } = useModuleUtils(
    batchApi.getUtils,
    {
      companies: [],
      items: {
 default: [],
deps: [company] 
},
    },
    {
 companyId: company,
setCompanyId: setCompany 
}
  )

  // Format companies and items using useOpt helper hook
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const itemOptions = useOpt(items, 'id', (item) => `${item.name} (${item.sku || 'N/A'})`)

  return (
    <PageAccessGuard featureName="batch" requiredAction="view">
      <ModuleStateGuard
        initLoading={permissionsLoading || initLoading}
        subName="Inventory Management"
        title="Batch"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Batch Management" />
        <Row>
          <Col xl={12}>
            <BatchManager
              companyId={company}
              setCompanyId={setCompany}
              can={can}
              itemOptions={itemOptions}
              hideItemColumn={false}
            >
              {({
                activeFilters,
                handleFilterChange,
                handleResetFilter,
                createModal,
                modelHistoryModal,
                handleCompanyChange,
              }) => (
                <BatchFilters
                  companyOptions={companyOptions}
                  company={company}
                  onCompanyChange={handleCompanyChange}
                  itemOptions={itemOptions}
                  filters={activeFilters}
                  onFilterChange={handleFilterChange}
                  onClearFilters={handleResetFilter}
                  canCreate={can.create}
                  onCreateClick={createModal.show}
                  canAuditViewModel={can.auditViewModel}
                  onOpenHistory={modelHistoryModal.show}
                />
              )}
            </BatchManager>
          </Col>
        </Row>
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default BatchPage
