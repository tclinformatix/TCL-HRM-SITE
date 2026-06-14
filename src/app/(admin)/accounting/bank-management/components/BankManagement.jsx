'use client'

import { useState, useEffect, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { Tab, Nav } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import LoadingComponent from '@/components/LoadingComponent'
import useUrlFilter from '@/hooks/useUrlFilter'
import BankTab from './BankTab'
import BankAccountTab from './BankAccountTab'
import { bankApi } from '../utils/bankApi'
import { toArray, toOpt } from '../utils/helper'

/**
 * Bank Management shell — two tabs (Banks | Bank Accounts) sharing the selected
 * company via the `?company=` URL param (the company's UUID `id`).
 */
const BankManagement = ({ uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const [companies, setCompanies] = useState([])
  const [initLoading, setInitLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('banks')

  useEffect(() => {
    ;(async () => {
      try {
        const data = await bankApi.getCompanies()
        const list = toArray(data?.companies ?? data)
        setCompanies(list)
        // Default the company (UUID id) if the URL doesn't already name a valid one.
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

  const companyOptions = useMemo(() => toOpt(companies, (c) => String(c.id), (c) => c.company_name), [companies])

  if (initLoading) {
    return <LoadingComponent subName="Accounting" title="Bank Management" message="Loading companies…" />
  }

  return (
    <Tab.Container activeKey={activeTab} onSelect={(k) => setActiveTab(k || 'banks')}>
      <Nav variant="tabs" className="px-3 pt-2">
        <Nav.Item>
          <Nav.Link eventKey="banks" className="d-inline-flex align-items-center gap-1">
            <IconifyIcon icon="solar:buildings-2-broken" /> Banks
          </Nav.Link>
        </Nav.Item>
        <Nav.Item>
          <Nav.Link eventKey="accounts" className="d-inline-flex align-items-center gap-1">
            <IconifyIcon icon="solar:card-2-broken" /> Bank Accounts
          </Nav.Link>
        </Nav.Item>
      </Nav>
      <Tab.Content>
        <Tab.Pane eventKey="banks" mountOnEnter unmountOnExit>
          <BankTab companyOptions={companyOptions} uiPermissions={uiPermissions} showAlert={showAlert} />
        </Tab.Pane>
        <Tab.Pane eventKey="accounts" mountOnEnter unmountOnExit>
          <BankAccountTab companyOptions={companyOptions} uiPermissions={uiPermissions} showAlert={showAlert} />
        </Tab.Pane>
      </Tab.Content>
    </Tab.Container>
  )
}

export default BankManagement
