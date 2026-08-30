'use client'

import { Suspense, useMemo, useState, useEffect, useCallback, useRef } from 'react'
import { Card, CardBody, Col, Row, Tab, Nav } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useModulePermissions from '@/hooks/useModulePermissions'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import useTabState from '@/hooks/useTabState'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import BackButton from '@/components/ui/BackButton'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { showToast } from '@/utils/toast'

import { bankApi } from './utils/bankApi'
import { toArray } from './utils/helper'
import BankTab from './components/BankTab'
import BankAccountTab from './components/BankAccountTab'

const BankManagementPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const [companies, setCompanies] = useState([])
  const [selectedCompany, setSelectedCompany] = useState(() => searchParams.get('company') || '')
  const [initLoading, setInitLoading] = useState(true)

  // ── Permissions ───────────────────────────────────────────────────────────
  const { loading: banksPermLoading, can: canBanks } = useModulePermissions('bank-management', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])
  const { loading: accountsPermLoading, can: canAccounts } = useModulePermissions('bank-accounts', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  const permissionsLoading = banksPermLoading || accountsPermLoading

  const uiPermissions = useMemo(() => {
    return {
      banks: {
        canView: canBanks.view,
        canCreate: canBanks.create,
        canUpdate: canBanks.update,
        canDelete: canBanks.delete,
        canAuditView: canBanks['audit-view'],
        canAuditViewModel: canBanks['audit-view-model'],
      },
      accounts: {
        canView: canAccounts.view,
        canCreate: canAccounts.create,
        canUpdate: canAccounts.update,
        canDelete: canAccounts.delete,
        canAuditView: canAccounts['audit-view'],
        canAuditViewModel: canAccounts['audit-view-model'],
      },
    }
  }, [canBanks, canAccounts])

  const firstAuthorizedTab = useMemo(() => {
    if (uiPermissions.banks.canView) return 'banks'
    if (uiPermissions.accounts.canView) return 'accounts'
    return 'banks'
  }, [uiPermissions])

  // ── Tab State ─────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useTabState('tab', firstAuthorizedTab)
  const [lastValidTab, setLastValidTab] = useState('')

  useEffect(() => {
    if (activeTab && uiPermissions[activeTab]?.canView) {
      setLastValidTab(activeTab)
    }
  }, [activeTab, uiPermissions])

  // Clear tab-specific filters when the active tab changes (except company/tab).
  // A drill-down from Banks into Bank Accounts arrives with the filter it wants
  // already set, so it opts out of this one reset.
  const lastTabRef = useRef(activeTab)
  const carryFiltersRef = useRef(false)
  useEffect(() => {
    if (lastTabRef.current !== activeTab) {
      lastTabRef.current = activeTab
      if (carryFiltersRef.current) {
        carryFiltersRef.current = false
        return
      }
      patchUrl({}, ['page', 'page_size', 'search', 'bank', 'status'])
    }
  }, [activeTab, patchUrl])

  // Opening a bank means "show me this bank's accounts". One URL write does both
  // jobs — `useTabState` reads the active tab back out of the URL — so the tab
  // switch and the bank filter land together instead of racing each other.
  const openBankAccounts = useCallback(
    (bank) => {
      if (!bank?.id) return
      carryFiltersRef.current = true
      patchUrl({ tab: 'accounts', bank: String(bank.id), page: '1' }, ['search', 'status'])
    },
    [patchUrl],
  )

  // Sync searchParams -> state (company)
  useEffect(() => {
    const urlCompanyId = searchParams.get('company')
    if (urlCompanyId && urlCompanyId !== selectedCompany) {
      setSelectedCompany(urlCompanyId)
    }
  }, [searchParams, selectedCompany])

  // Sync state -> searchParams (company)
  useEffect(() => {
    const urlCompanyId = searchParams.get('company')
    if (urlCompanyId !== selectedCompany) {
      if (selectedCompany) {
        patchUrl('company', selectedCompany)
      } else {
        patchUrl({}, ['company'])
      }
    }
  }, [selectedCompany, searchParams, patchUrl])

  // Fetch initial company list using bank utils endpoint
  useEffect(() => {
    ;(async () => {
      try {
        const data = await bankApi.getBankUtils()
        const list = toArray(data?.companies ?? data)
        setCompanies(list)
        
        // Auto select first company if no company is selected
        const current = searchParams.get('company')
        if (current && list.some((c) => String(c.id) === String(current))) {
          setSelectedCompany(current)
        } else if (list.length > 0) {
          setSelectedCompany(String(list[0].id))
        }
      } catch (err) {
        showToast(err.message || 'Failed to load companies', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const companyOptions = useOpt(companies, 'id', 'company_name')

  const handleCompanyChange = useCallback(
    (value) => {
      setSelectedCompany(value)
      patchUrl({ company: value }, ['page', 'page_size', 'search', 'bank', 'status'])
    },
    [patchUrl],
  )

  const showAlert = useCallback((message, type = 'success') => {
    showToast(message, type)
  }, [])

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Accounting"
        title="Bank Management"
        message="Checking permissions…"
      />
    )
  }

  const hasAnyView = uiPermissions.banks.canView || uiPermissions.accounts.canView

  if (!hasAnyView) {
    return <AccessDeniedView featureName="Bank Management" card />
  }

  return (
    <>
      <PageTitle title="Bank Management" />

      <Row>
        <Col xl={12}>
          <Card>
            <CardBody className="p-0">
              <Tab.Container activeKey={activeTab} onSelect={(k) => setActiveTab(k || firstAuthorizedTab)}>
                {activeTab !== 'banks' && uiPermissions.banks.canView && (
                  <div className="px-3 pt-3">
                    <BackButton onClick={() => setActiveTab('banks')} />
                  </div>
                )}
                
                <div className="border-bottom px-3 pt-2">
                  <Nav variant="tabs" className="border-bottom-0">
                    {uiPermissions.banks.canView && (
                      <Nav.Item>
                        <Nav.Link eventKey="banks" className="d-inline-flex align-items-center gap-1">
                          <IconifyIcon icon="solar:buildings-2-broken" /> Banks
                        </Nav.Link>
                      </Nav.Item>
                    )}
                    {uiPermissions.accounts.canView && (
                      <Nav.Item>
                        <Nav.Link eventKey="accounts" className="d-inline-flex align-items-center gap-1">
                          <IconifyIcon icon="solar:card-2-broken" /> Bank Accounts
                        </Nav.Link>
                      </Nav.Item>
                    )}
                  </Nav>
                </div>

                <Tab.Content>
                  <Tab.Pane eventKey="banks" mountOnEnter unmountOnExit>
                    {uiPermissions.banks.canView ? (
                      <Suspense fallback={<LoadingComponent subName="Accounting" title="Banks" message="Loading..." />}>
                        <BankTab
                          companyId={selectedCompany}
                          companyOptions={companyOptions}
                          onCompanyChange={handleCompanyChange}
                          uiPermissions={uiPermissions.banks}
                          showAlert={showAlert}
                          onOpenAccounts={uiPermissions.accounts.canView ? openBankAccounts : null}
                        />
                      </Suspense>
                    ) : (
                      <AccessDeniedView tabName="Banks" onBack={() => setActiveTab(lastValidTab || firstAuthorizedTab)} />
                    )}
                  </Tab.Pane>

                  <Tab.Pane eventKey="accounts" mountOnEnter unmountOnExit>
                    {uiPermissions.accounts.canView ? (
                      <Suspense fallback={<LoadingComponent subName="Accounting" title="Bank Accounts" message="Loading..." />}>
                        <BankAccountTab
                          companyId={selectedCompany}
                          companyOptions={companyOptions}
                          onCompanyChange={handleCompanyChange}
                          uiPermissions={uiPermissions.accounts}
                          showAlert={showAlert}
                        />
                      </Suspense>
                    ) : (
                      <AccessDeniedView tabName="Bank Accounts" onBack={() => setActiveTab(lastValidTab || firstAuthorizedTab)} />
                    )}
                  </Tab.Pane>
                </Tab.Content>
              </Tab.Container>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
  )
}

export default BankManagementPage
