'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { Tab, Nav } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useUrlFilter from '@/hooks/useUrlFilter'
import useUrlCompany from '@/hooks/useUrlCompany'
import useOpt from '@/hooks/useOpt'
import useTabState from '@/hooks/useTabState'
import BackButton from '@/components/ui/BackButton'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import StockAdjustmentTab from './StockAdjustmentTab'
import PhysicalCountTab from './PhysicalCountTab'
import { stockAdjustmentApi } from '../utils/stockAdjustmentApi'

const StockAdjustmentManagement = ({ uiPermissions, showAlert }) => {
  const patchUrl = useUrlFilter()
  const { companies, companyId: selectedCompany, loading: initLoading } = useUrlCompany(
    () => stockAdjustmentApi.getUtils().then((data) => data?.companies),
    { onError: (err) => showAlert(err.message || 'Failed to load companies', 'danger') },
  )

  const firstAuthorizedTab = useMemo(() => {
    if (uiPermissions.physicalCount.canView) return 'physical-count'
    if (uiPermissions.adjustment.canView) return 'adjustment'
    return 'physical-count'
  }, [uiPermissions])

  const [activeTab, setActiveTab] = useTabState('tab', firstAuthorizedTab)
  const [lastValidTab, setLastValidTab] = useState('')

  useEffect(() => {
    const isAdjustment = activeTab === 'adjustment'
    const perm = isAdjustment ? uiPermissions.adjustment : uiPermissions.physicalCount
    if (activeTab && perm?.canView) {
      setLastValidTab(activeTab)
    }
  }, [activeTab, uiPermissions])

  const handleTabSelect = useCallback((tabName) => {
    setActiveTab(tabName)
  }, [setActiveTab])

  const companyOptions = useOpt(companies, 'id', 'company_name')

  const handleCompanyChange = (value) => {
    patchUrl({ company: value }, ['page', 'page_size', 'search', 'status', 'warehouse', 'date_from', 'date_to', 'is_reversed'])
  }

  if (initLoading) {
    return <LoadingComponent subName="Inventory" title="Stock Adjustment & Count" message="Loading companies…" />
  }

  return (
    <Tab.Container activeKey={activeTab} onSelect={(k) => handleTabSelect(k || 'physical-count')}>
      {activeTab !== 'physical-count' && uiPermissions.physicalCount.canView && (
        <div className="px-3 pt-3">
          <BackButton onClick={() => handleTabSelect('physical-count')} text="Back to Physical Counts" />
        </div>
      )}
      <div className="border-bottom px-3 pt-2">
        <Nav variant="tabs" className="border-bottom-0">
          {uiPermissions.physicalCount.canView && (
            <Nav.Item>
              <Nav.Link eventKey="physical-count" className="d-inline-flex align-items-center gap-1">
                <IconifyIcon icon="solar:checklist-broken" /> Physical Count
              </Nav.Link>
            </Nav.Item>
          )}
          {uiPermissions.adjustment.canView && (
            <Nav.Item>
              <Nav.Link eventKey="adjustment" className="d-inline-flex align-items-center gap-1">
                <IconifyIcon icon="solar:document-text-broken" /> Stock Adjustment
              </Nav.Link>
            </Nav.Item>
          )}
        </Nav>
      </div>
      <Tab.Content>
        <Tab.Pane eventKey="adjustment" mountOnEnter unmountOnExit>
          {uiPermissions.adjustment.canView ? (
            <StockAdjustmentTab
              companyId={selectedCompany}
              companyOptions={companyOptions}
              onCompanyChange={handleCompanyChange}
              uiPermissions={uiPermissions.adjustment}
              showAlert={showAlert}
            />
          ) : (
            <AccessDeniedView tabName="Stock Adjustment" onBack={() => handleTabSelect(lastValidTab || firstAuthorizedTab)} />
          )}
        </Tab.Pane>
        <Tab.Pane eventKey="physical-count" mountOnEnter unmountOnExit>
          {uiPermissions.physicalCount.canView ? (
            <PhysicalCountTab
              companyId={selectedCompany}
              companyOptions={companyOptions}
              onCompanyChange={handleCompanyChange}
              uiPermissions={uiPermissions.physicalCount}
              showAlert={showAlert}
            />
          ) : (
            <AccessDeniedView tabName="Physical Count" onBack={() => handleTabSelect(lastValidTab || firstAuthorizedTab)} />
          )}
        </Tab.Pane>
      </Tab.Content>
    </Tab.Container>
  )
}

export default StockAdjustmentManagement
