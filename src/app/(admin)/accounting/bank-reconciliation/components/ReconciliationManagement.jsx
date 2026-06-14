'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { Tab, Nav, Row, Col, Form } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import LoadingComponent from '@/components/LoadingComponent'
import useUrlFilter from '@/hooks/useUrlFilter'
import ManualReconcileSection from './ManualReconcileSection'
import StatementTableSection from './StatementTableSection'
import ReconciliationTableSection from './ReconciliationTableSection'
import { reconciliationApi } from '../utils/reconciliationApi'
import { toArray } from '../../accounting-configuration/shared/normalize'

/** Bank Reconciliation shell — statements + reconciliations, scoped by company/bank account. */
const ReconciliationManagement = ({ uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const companyId = searchParams.get('company') || ''
  const bankAccount = searchParams.get('bank') || ''

  const [companies, setCompanies] = useState([])
  const [bankAccounts, setBankAccounts] = useState([])
  const [initLoading, setInitLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('manual')

  useEffect(() => {
    ;(async () => {
      try {
        const data = await reconciliationApi.lookups.companies()
        const list = toArray(data?.companies ?? data)
        setCompanies(list)
        const current = searchParams.get('company')
        if (!current || !list.some((c) => String(c.id) === String(current))) {
          if (list[0]?.id) patchUrl({ company: String(list[0].id) })
        }
      } catch (e) { showAlert(e.message, 'danger') } finally { setInitLoading(false) }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!companyId) return
    reconciliationApi.lookups.bankAccounts(companyId)
      .then((res) => setBankAccounts(toArray(res?.results ?? res?.data ?? res)))
      .catch((e) => showAlert(e.message, 'danger'))
  }, [companyId]) // eslint-disable-line react-hooks/exhaustive-deps

  const companyOptions = useMemo(() => companies.map((c) => ({ value: String(c.id), label: c.company_name })), [companies])
  const bankOptions = useMemo(
    () => bankAccounts.map((a) => ({ value: String(a.id), label: `${a.account_number || a.account_name || a.id}${a.bank_name ? ` — ${a.bank_name}` : ''}` })),
    [bankAccounts],
  )

  const onCompany = useCallback((v) => patchUrl({ company: v, bank: '' }), [patchUrl])

  if (initLoading) return <LoadingComponent subName="Accounting" title="Bank Reconciliation" message="Loading companies…" />

  const shared = { companyId, bankAccount, bankAccounts, uiPermissions, showAlert }

  return (
    <div>
      <div className="p-3 border-bottom bg-light-subtle">
        <Row className="g-2 align-items-end">
          <Col md={4}>
            <Form.Label className="small text-muted mb-1">Company</Form.Label>
            <Form.Select value={companyId} onChange={(e) => onCompany(e.target.value)}>
              {companyOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Form.Select>
          </Col>
          <Col md={4}>
            <Form.Label className="small text-muted mb-1">Bank Account</Form.Label>
            <Form.Select value={bankAccount} onChange={(e) => patchUrl({ bank: e.target.value })}>
              <option value="">All bank accounts</option>
              {bankOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Form.Select>
          </Col>
        </Row>
      </div>

      <Tab.Container activeKey={activeTab} onSelect={(k) => setActiveTab(k || 'manual')}>
        <Nav variant="tabs" className="px-3 pt-2">
          <Nav.Item>
            <Nav.Link eventKey="manual" className="d-inline-flex align-items-center gap-1">
              <IconifyIcon icon="solar:checklist-broken" /> Reconcile Entry
            </Nav.Link>
          </Nav.Item>
          <Nav.Item>
            <Nav.Link eventKey="statements" className="d-inline-flex align-items-center gap-1">
              <IconifyIcon icon="solar:document-text-broken" /> Bank Statements
            </Nav.Link>
          </Nav.Item>
          <Nav.Item>
            <Nav.Link eventKey="recons" className="d-inline-flex align-items-center gap-1">
              <IconifyIcon icon="solar:checklist-minimalistic-broken" /> Reconciliations
            </Nav.Link>
          </Nav.Item>
        </Nav>
        <Tab.Content>
          <Tab.Pane eventKey="manual" mountOnEnter unmountOnExit>
            <ManualReconcileSection {...shared} />
          </Tab.Pane>
          <Tab.Pane eventKey="statements" mountOnEnter unmountOnExit>
            <StatementTableSection {...shared} />
          </Tab.Pane>
          <Tab.Pane eventKey="recons" mountOnEnter unmountOnExit>
            <ReconciliationTableSection {...shared} />
          </Tab.Pane>
        </Tab.Content>
      </Tab.Container>
    </div>
  )
}

export default ReconciliationManagement
