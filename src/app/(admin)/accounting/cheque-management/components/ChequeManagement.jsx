'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { Tab, Nav, Row, Col, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useUrlFilter from '@/hooks/useUrlFilter'
import FilterContainer from '@/components/ui/FilterContainer'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import ChequeTableSection from './ChequeTableSection'
import ChequeBookTableSection from './ChequeBookTableSection'
import DepositSlipTableSection from './DepositSlipTableSection'
import PrintTemplatesTab from './PrintTemplatesTab'
import { chequeApi } from '../utils/chequeApi'
import { toArray } from '../utils/helper'

import AccessDeniedView from '@/components/guards/AccessDeniedView'

/**
 * Cheque Management shell — a complete, self-contained treasury module.
 * Tabs: Cheque Register · PDC Register · Cheque Books · Deposit Slips.
 * The selected company (`?company=` UUID id) and bank account are shared by all
 * tabs so a user can pivot between related records without losing context.
 */
const ChequeManagement = ({ uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const [companies, setCompanies] = useState([])
  const [bankAccounts, setBankAccounts] = useState([])
  const [initLoading, setInitLoading] = useState(true)

  const activeTab = useMemo(() => {
    const tabParam = searchParams.get('tab')
    if (tabParam) return tabParam

    // Default fallbacks to first authorized tab
    if (uiPermissions.register.canView) return 'register'
    if (uiPermissions.pdc.canView) return 'pdc'
    if (uiPermissions.books.canView) return 'books'
    if (uiPermissions.slips.canView) return 'slips'
    if (uiPermissions.templates.canView) return 'templates'

    return 'register'
  }, [searchParams, uiPermissions])

  const [lastValidTab, setLastValidTab] = useState('')

  useEffect(() => {
    if (activeTab && uiPermissions[activeTab]?.canView) {
      setLastValidTab(activeTab)
    }
  }, [activeTab, uiPermissions])

  const firstAuthorizedTab = useMemo(() => {
    if (uiPermissions.register.canView) return 'register'
    if (uiPermissions.pdc.canView) return 'pdc'
    if (uiPermissions.books.canView) return 'books'
    if (uiPermissions.slips.canView) return 'slips'
    if (uiPermissions.templates.canView) return 'templates'
    return 'register'
  }, [uiPermissions])

  const handleTabSelect = useCallback((tabName) => {
    const updates = { direction: '', status: '' }
    if (tabName && tabName !== 'register') {
      updates.tab = tabName
    } else {
      updates.tab = ''
    }
    patchUrl(updates)
  }, [patchUrl])

  const companyId = searchParams.get('company') || ''
  const bankAccount = searchParams.get('bank') || ''

  // Load companies once.
  useEffect(() => {
    ;(async () => {
      try {
        const data = await chequeApi.lookups.companies()
        const list = toArray(data?.companies)
        setCompanies(list)
        const current = searchParams.get('company')
        if (!current || !list.some((c) => String(c.id) === String(current))) {
          if (list[0]?.id) patchUrl({ company: String(list[0].id) })
        }
      } catch (err) {
        showAlert(err.message || 'Failed to load companies', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Load bank accounts whenever the company changes.
  useEffect(() => {
    if (!companyId) return
    ;(async () => {
      try {
        const res = await chequeApi.lookups.bankAccounts(companyId)
        setBankAccounts(toArray(res?.bank_accounts))
      } catch (err) {
        showAlert(err.message || 'Failed to load bank accounts', 'danger')
      }
    })()
  }, [companyId]) // eslint-disable-line react-hooks/exhaustive-deps

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const bankAccountOptions = useOpt(
    bankAccounts,
    'id',
    (a) => `${a.account_number || a.id}${a.bank_name ? ` — ${a.bank_name}` : ''}`,
  )

  const onCompany = useCallback((value) => patchUrl({ company: value, bank: '' }), [patchUrl])
  const onBank = useCallback((value) => patchUrl({ bank: value }), [patchUrl])

  if (initLoading) {
    return <LoadingComponent subName="Accounting" title="Cheque Management" message="Loading companies…" />
  }

  const shared = { companyId, bankAccount, bankAccounts, bankAccountOptions, showAlert }

  return (
    <div>
      {/* Shared scope bar */}
      <div className="px-3 pt-3">
        <FilterContainer activeFilterCount={bankAccount ? 1 : 0}>
          <Row className="g-2 align-items-end">
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Company"
                required
                options={companyOptions}
                value={companyId}
                onChange={(e) => onCompany(e.target.value)}
                placeholder="Select company..."
                showIcon={false}
              />
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Bank Account"
                options={bankAccountOptions}
                value={bankAccount}
                onChange={(e) => onBank(e.target.value)}
                placeholder="All bank accounts"
                showIcon={false}
              />
            </Col>
          </Row>
        </FilterContainer>
      </div>

      <Tab.Container activeKey={activeTab} onSelect={(k) => handleTabSelect(k || 'register')}>
        <Nav variant="tabs" className="px-3 pt-2">
          {uiPermissions.register.canView && (
            <Nav.Item>
              <Nav.Link eventKey="register" className="d-inline-flex align-items-center gap-1">
                <IconifyIcon icon="solar:bill-list-broken" /> Cheque Register
              </Nav.Link>
            </Nav.Item>
          )}
          {uiPermissions.pdc.canView && (
            <Nav.Item>
              <Nav.Link eventKey="pdc" className="d-inline-flex align-items-center gap-1">
                <IconifyIcon icon="solar:calendar-mark-broken" /> PDC Register
              </Nav.Link>
            </Nav.Item>
          )}
          {uiPermissions.books.canView && (
            <Nav.Item>
              <Nav.Link eventKey="books" className="d-inline-flex align-items-center gap-1">
                <IconifyIcon icon="solar:notebook-broken" /> Cheque Books
              </Nav.Link>
            </Nav.Item>
          )}
          {uiPermissions.slips.canView && (
            <Nav.Item>
              <Nav.Link eventKey="slips" className="d-inline-flex align-items-center gap-1">
                <IconifyIcon icon="solar:bill-check-broken" /> Deposit Slips
              </Nav.Link>
            </Nav.Item>
          )}
          {uiPermissions.templates.canView && (
            <Nav.Item>
              <Nav.Link eventKey="templates" className="d-inline-flex align-items-center gap-1">
                <IconifyIcon icon="solar:ruler-pen-broken" /> Print Templates
              </Nav.Link>
            </Nav.Item>
          )}
        </Nav>
        <Tab.Content>
          <Tab.Pane eventKey="register" mountOnEnter unmountOnExit>
            {uiPermissions.register.canView ? (
              <ChequeTableSection mode="register" {...shared} uiPermissions={uiPermissions.register} />
            ) : (
              <AccessDeniedView tabName="Cheque Register" onBack={() => handleTabSelect(lastValidTab || firstAuthorizedTab)} />
            )}
          </Tab.Pane>
          <Tab.Pane eventKey="pdc" mountOnEnter unmountOnExit>
            {uiPermissions.pdc.canView ? (
              <ChequeTableSection mode="pdc" {...shared} uiPermissions={uiPermissions.pdc} />
            ) : (
              <AccessDeniedView tabName="PDC Register" onBack={() => handleTabSelect(lastValidTab || firstAuthorizedTab)} />
            )}
          </Tab.Pane>
          <Tab.Pane eventKey="books" mountOnEnter unmountOnExit>
            {uiPermissions.books.canView ? (
              <ChequeBookTableSection {...shared} uiPermissions={uiPermissions.books} />
            ) : (
              <AccessDeniedView tabName="Cheque Books" onBack={() => handleTabSelect(lastValidTab || firstAuthorizedTab)} />
            )}
          </Tab.Pane>
          <Tab.Pane eventKey="slips" mountOnEnter unmountOnExit>
            {uiPermissions.slips.canView ? (
              <DepositSlipTableSection {...shared} uiPermissions={uiPermissions.slips} />
            ) : (
              <AccessDeniedView tabName="Deposit Slips" onBack={() => handleTabSelect(lastValidTab || firstAuthorizedTab)} />
            )}
          </Tab.Pane>
          <Tab.Pane eventKey="templates" mountOnEnter unmountOnExit>
            {uiPermissions.templates.canView ? (
              <PrintTemplatesTab companyId={companyId} uiPermissions={uiPermissions.templates} showAlert={showAlert} />
            ) : (
              <AccessDeniedView tabName="Print Templates" onBack={() => handleTabSelect(lastValidTab || firstAuthorizedTab)} />
            )}
          </Tab.Pane>
        </Tab.Content>
      </Tab.Container>
    </div>
  )
}

export default ChequeManagement
