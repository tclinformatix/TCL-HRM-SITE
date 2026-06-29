'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { Tab, Nav } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import BankTab from './BankTab'
import BankAccountTab from './BankAccountTab'
import { bankApi } from '../utils/bankApi'
import { toArray } from '../utils/helper'

import BackButton from '@/components/ui/BackButton'

import AccessDeniedView from '@/components/guards/AccessDeniedView'

/**
 * Bank Management shell — two tabs (Banks | Bank Accounts) sharing the selected
 * company via the `?company=` URL param (the company's UUID `id`).
 */
const BankManagement = ({ uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const [companies, setCompanies] = useState([])
  const [selectedCompany, setSelectedCompany] = useState(() => searchParams.get('company') || '')
  const [initLoading, setInitLoading] = useState(true)

  const activeTab = useMemo(() => {
    const tabParam = searchParams.get('tab')
    if (tabParam) return tabParam

    // Fallbacks to first authorized tab
    if (uiPermissions.banks.canView) return 'banks'
    if (uiPermissions.accounts.canView) return 'accounts'

    return 'banks'
  }, [searchParams, uiPermissions])

  const [lastValidTab, setLastValidTab] = useState('')

  useEffect(() => {
    if (activeTab && uiPermissions[activeTab]?.canView) {
      setLastValidTab(activeTab)
    }
  }, [activeTab, uiPermissions])

  const firstAuthorizedTab = useMemo(() => {
    if (uiPermissions.banks.canView) return 'banks'
    if (uiPermissions.accounts.canView) return 'accounts'
    return 'banks'
  }, [uiPermissions])

  const handleTabSelect = useCallback((tabName) => {
    const updates = {}
    if (tabName && tabName !== 'banks') {
      updates.tab = tabName
    } else {
      updates.tab = ''
    }
    patchUrl(updates)
  }, [patchUrl])

  // Sync searchParams -> state (autofill)
  useEffect(() => {
    const urlCompanyId = searchParams.get('company')
    if (urlCompanyId && urlCompanyId !== selectedCompany) {
      setSelectedCompany(urlCompanyId)
    }
  }, [searchParams, selectedCompany])

  // Sync state -> searchParams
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
        showAlert(err.message || 'Failed to load companies', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const companyOptions = useOpt(companies, 'id', 'company_name')

  const handleCompanyChange = (value) => {
    setSelectedCompany(value)
    patchUrl({ company: value }, ['page', 'page_size', 'search', 'bank'])
  }

  if (initLoading) {
    return <LoadingComponent subName="Accounting" title="Bank Management" message="Loading companies…" />
  }

  return (
    <Tab.Container activeKey={activeTab} onSelect={(k) => handleTabSelect(k || 'banks')}>
      {activeTab !== 'banks' && uiPermissions.banks.canView && (
        <div className="px-3 pt-3">
          <BackButton onClick={() => handleTabSelect('banks')} text="Back to Banks" />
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
            <BankTab
              companyId={selectedCompany}
              companyOptions={companyOptions}
              onCompanyChange={handleCompanyChange}
              uiPermissions={uiPermissions.banks}
              showAlert={showAlert}
            />
          ) : (
            <AccessDeniedView tabName="Banks" onBack={() => handleTabSelect(lastValidTab || firstAuthorizedTab)} />
          )}
        </Tab.Pane>
        <Tab.Pane eventKey="accounts" mountOnEnter unmountOnExit>
          {uiPermissions.accounts.canView ? (
            <BankAccountTab
              companyId={selectedCompany}
              companyOptions={companyOptions}
              onCompanyChange={handleCompanyChange}
              uiPermissions={uiPermissions.accounts}
              showAlert={showAlert}
            />
          ) : (
            <AccessDeniedView tabName="Bank Accounts" onBack={() => handleTabSelect(lastValidTab || firstAuthorizedTab)} />
          )}
        </Tab.Pane>
      </Tab.Content>
    </Tab.Container>
  )
}

export default BankManagement
