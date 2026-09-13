'use client'

import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import { Tab, Nav, Row, Col, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useUrlFilter from '@/hooks/useUrlFilter'
import useTabState from '@/hooks/useTabState'
import useOpt from '@/hooks/useOpt'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import CompanyFilter from '@/components/ui/CompanyFilter'
import ManualReconcileSection from './ManualReconcileSection'
import StatementTableSection from './StatementTableSection'
import ReconciliationTableSection from './ReconciliationTableSection'
import { reconciliationApi } from '../utils/reconciliationApi'
import { toArray } from '../../accounting-configuration/shared/normalize'
import { showToast } from '@/utils/toast'

/** Bank Reconciliation shell — statements + reconciliations, scoped by company/bank account. */
const ReconciliationManagement = ({ uiPermissions }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const companyId = searchParams.get('company') || ''
  const bankAccount = searchParams.get('bank') || ''

  const [companies, setCompanies] = useState([])
  const [bankAccounts, setBankAccounts] = useState([])
  const [bankStatementStatuses, setBankStatementStatuses] = useState({})
  const [initLoading, setInitLoading] = useState(true)

  const { reconcileEntry, bankStatements, reconciliations } = uiPermissions

  const allowedTabs = useMemo(() => {
    const tabs = []
    if (reconcileEntry.view) {
      tabs.push({ id: 'manual', label: 'Reconcile Entry', icon: 'solar:checklist-broken' })
    }
    if (bankStatements.view) {
      tabs.push({ id: 'statements', label: 'Bank Statements', icon: 'solar:document-text-broken' })
    }
    if (reconciliations.view) {
      tabs.push({ id: 'recons', label: 'Reconciliations', icon: 'solar:checklist-minimalistic-broken' })
    }
    return tabs
  }, [reconcileEntry, bankStatements, reconciliations])

  const defaultTab = allowedTabs[0]?.id || ''
  const [activeTab, setActiveTab] = useTabState('tab', defaultTab)

  const lastTabRef = useRef(activeTab)
  useEffect(() => {
    if (lastTabRef.current !== activeTab) {
      lastTabRef.current = activeTab
      patchUrl({}, ['page', 'page_size', 'search', 'status', 'from_date', 'to_date', 'pending_only'])
    }
  }, [activeTab, patchUrl])

  useEffect(() => {
    ;(async () => {
      try {
        setInitLoading(true)
        const data = await reconciliationApi.lookups.utils()
        const list = toArray(data?.companies)
        setCompanies(list)
        if (data?.bank_statement_status) {
          setBankStatementStatuses(data.bank_statement_status)
        }

        // Auto select first company if not present in URL or not in the loaded list
        const current = searchParams.get('company')
        if (!current || !list.some((c) => String(c.id) === String(current))) {
          if (list[0]?.id) patchUrl({ company: String(list[0].id) })
        }
      } catch (e) {
        showToast(e.message, 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!companyId) return
    reconciliationApi.lookups.utils(companyId)
      .then((data) => {
        setBankAccounts(toArray(data?.bank_accounts))
        if (data?.bank_statement_status) {
          setBankStatementStatuses(data.bank_statement_status)
        }
      })
      .catch((e) => showToast(e.message, 'danger'))
  }, [companyId]) // eslint-disable-line react-hooks/exhaustive-deps

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const bankOptions = useOpt(bankAccounts, 'id', (a) => `${a.account_number || a.id}${a.bank_name ? ` — ${a.bank_name}` : ''}`)

  const onCompany = useCallback(
    (v) => patchUrl({ company: v, bank: '' }, ['page', 'page_size', 'search', 'status', 'from_date', 'to_date', 'pending_only']),
    [patchUrl]
  )
  const onBank = useCallback(
    (v) => patchUrl({ bank: v }, ['page', 'page_size', 'search', 'status', 'from_date', 'to_date', 'pending_only']),
    [patchUrl]
  )

  if (initLoading) return <LoadingComponent subName="Accounting" title="Bank Reconciliation" message="Loading companies…" />

  if (allowedTabs.length === 0) {
    return (
      <div className="p-4 text-center">
        <h5 className="text-danger">Access Denied</h5>
        <p className="text-muted">You do not have permission to view any tabs in this section.</p>
      </div>
    )
  }

  const shared = {
    companyId,
    companyOptions,
    onCompany,
    bankAccount,
    bankAccounts,
    bankAccountOptions: bankOptions,
    onBank,
    bankStatementStatuses,
    uiPermissions,
    showAlert: showToast,
  }

  return (
    <div>
      <Tab.Container activeKey={activeTab} onSelect={(k) => setActiveTab(k || defaultTab)}>
        <Nav variant="tabs" className="px-3 pt-3 mb-0">
          {reconcileEntry.view && (
            <Nav.Item>
              <Nav.Link eventKey="manual" className="d-inline-flex align-items-center gap-1">
                <IconifyIcon icon="solar:checklist-broken" /> Reconcile Entry
              </Nav.Link>
            </Nav.Item>
          )}
          {bankStatements.view && (
            <Nav.Item>
              <Nav.Link eventKey="statements" className="d-inline-flex align-items-center gap-1">
                <IconifyIcon icon="solar:document-text-broken" /> Bank Statements
              </Nav.Link>
            </Nav.Item>
          )}
          {reconciliations.view && (
            <Nav.Item>
              <Nav.Link eventKey="recons" className="d-inline-flex align-items-center gap-1">
                <IconifyIcon icon="solar:checklist-minimalistic-broken" /> Reconciliations
              </Nav.Link>
            </Nav.Item>
          )}
        </Nav>
        <Tab.Content>
          {reconcileEntry.view && (
            <Tab.Pane eventKey="manual" mountOnEnter unmountOnExit>
              <ManualReconcileSection {...shared} />
            </Tab.Pane>
          )}
          {bankStatements.view && (
            <Tab.Pane eventKey="statements" mountOnEnter unmountOnExit>
              <StatementTableSection {...shared} />
            </Tab.Pane>
          )}
          {reconciliations.view && (
            <Tab.Pane eventKey="recons" mountOnEnter unmountOnExit>
              <ReconciliationTableSection {...shared} />
            </Tab.Pane>
          )}
        </Tab.Content>
      </Tab.Container>
    </div>
  )
}

export default ReconciliationManagement
