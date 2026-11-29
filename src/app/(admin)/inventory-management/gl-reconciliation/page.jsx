'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, Nav, Tab } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useModulePermissions from '@/hooks/useModulePermissions'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import useTabState from '@/hooks/useTabState'
import { showToast } from '@/utils/toast'
import { glReconciliationApi } from './utils/glReconciliationApi'
import PreviewTab from './components/PreviewTab'
import ReconciliationListTab from './components/ReconciliationListTab'
import ControlAccountsTab from './components/ControlAccountsTab'

const FEATURE = 'inventory-gl-reconciliation'

const GLReconciliationPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE, ['view', 'create', 'update', 'approve', 'export', 'audit-view-model'])

  const [apiError, setApiError] = useState(null)
  const [initLoading, setInitLoading] = useState(true)
  const [utils, setUtils] = useState(null)
  const [company, setCompany] = useState(searchParams.get('company') || '')
  const [tab, setTab] = useTabState('tab', 'preview')
  const [pendingCreate, setPendingCreate] = useState(false)

  const uiPermissions = useMemo(
    () => ({
      view: can.view,
      create: can.create,
      update: can.update,
      approve: can.approve,
      export: can.export,
      auditViewModel: can.auditViewModel,
    }),
    [can],
  )

  // Companies come from the same utils endpoint the other inventory pages use, so a
  // user only ever sees the companies their access service grants.
  useEffect(() => {
    ;(async () => {
      try {
        const res = await glReconciliationApi.getUtils({ static: 'true' })
        setUtils(res)
        const list = res?.companies || []
        const urlCompany = searchParams.get('company')
        let target = urlCompany
        if (!target || !list.some((c) => String(c.id) === String(target))) {
          target = list[0]?.id != null ? String(list[0].id) : ''
        }
        if (target) {
          setCompany(target)
          if (!urlCompany) patchUrl({ company: target })
        }
      } catch (err) {
        if (err.status === 404 || err.status === 500) setApiError(err)
        else showToast(err.message || 'Failed to load reconciliation setup.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Periods and warehouses are company-scoped and paginated: they reload when the company changes.
  const warehouseField = useUtilsOptions(glReconciliationApi.getUtils, 'warehouses', {
    params: { company_id: company },
    enabled: !!company,
    labelKey: (w) => (w.code ? `${w.code} - ${w.name}` : w.name),
  })
  const periodField = useUtilsOptions(glReconciliationApi.getUtils, 'periods', {
    params: { company_id: company },
    enabled: !!company,
    labelKey: 'name',
  })

  const handleCompanyChange = useCallback(
    (id) => {
      setCompany(id)
      patchUrl({ company: id, page: '1' })
    },
    [patchUrl],
  )

  const handleTabChange = useCallback(
    (key) => {
      setTab(key || 'preview')
      patchUrl({ tab: key || 'preview' })
    },
    [patchUrl],
  )

  const companyOptions = useOpt(utils?.companies || [], 'id', 'company_name')

  const tabs = useMemo(
    () => [
      { key: 'preview', label: 'Live Position', icon: 'solar:chart-square-broken' },
      { key: 'reconciliations', label: 'Reconciliations', icon: 'solar:clipboard-check-broken' },
      { key: 'control-accounts', label: 'Control Accounts', icon: 'solar:wallet-money-broken' },
    ],
    [],
  )

  if (permissionsLoading) {
    return <LoadingComponent subName="Inventory Management" title="Inventory GL Reconciliation" message="Checking permissions..." />
  }

  return (
    <PageAccessGuard featureName={FEATURE} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={initLoading}
        subName="Inventory Management"
        title="Inventory GL Reconciliation"
        message="Loading...">
        <PageTitle title="Inventory GL Reconciliation" />

        <Card>
          <CardBody className="p-0">
            <Tab.Container activeKey={tab} onSelect={handleTabChange}>
              <div className="border-bottom px-3 pt-2">
                <Nav variant="tabs" className="border-0">
                  {tabs.map((t) => (
                    <Nav.Item key={t.key}>
                      <Nav.Link eventKey={t.key} className="d-flex align-items-center gap-1 fw-semibold">
                        <IconifyIcon icon={t.icon} className="fs-16" /> {t.label}
                      </Nav.Link>
                    </Nav.Item>
                  ))}
                </Nav>
              </div>
              <Tab.Content>
                <Tab.Pane eventKey="preview">
                  <PreviewTab
                    companyId={company}
                    companyOptions={companyOptions}
                    onCompanyChange={handleCompanyChange}
                    warehouses={warehouseField.options}
                    warehouseDropdown={warehouseField.dropdownProps}
                    canCreate={uiPermissions.create}
                    onStartReconciliation={() => {
                      setPendingCreate(true)
                      handleTabChange('reconciliations')
                    }}
                  />
                </Tab.Pane>
                <Tab.Pane eventKey="reconciliations">
                  <ReconciliationListTab
                    companyId={company}
                    companyOptions={companyOptions}
                    onCompanyChange={handleCompanyChange}
                    periods={periodField.options}
                    periodDropdown={periodField.dropdownProps}
                    statuses={utils?.statuses || {}}
                    uiPermissions={uiPermissions}
                    showCreate={pendingCreate}
                    onCreateHandled={() => setPendingCreate(false)}
                  />
                </Tab.Pane>
                <Tab.Pane eventKey="control-accounts">
                  <ControlAccountsTab
                    companyId={company}
                    companyOptions={companyOptions}
                    onCompanyChange={handleCompanyChange}
                    uiPermissions={uiPermissions}
                  />
                </Tab.Pane>
              </Tab.Content>
            </Tab.Container>
          </CardBody>
        </Card>
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

const GLReconciliationPageWrapper = () => (
  <Suspense fallback={<LoadingComponent subName="Inventory Management" title="Inventory GL Reconciliation" message="Loading…" />}>
    <GLReconciliationPage />
  </Suspense>
)

export default GLReconciliationPageWrapper
