'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { Tab, Nav } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import LoadingComponent from '@/components/LoadingComponent'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import BankTab from './BankTab'
import BankAccountTab from './BankAccountTab'
import { bankApi } from '../utils/bankApi'
import { toArray } from '../utils/helper'

import BackButton from '@/components/BackButton'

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

  const companyOptions = useOpt(companies, 'id', 'company_name')

  if (initLoading) {
    return <LoadingComponent subName="Accounting" title="Bank Management" message="Loading companies…" />
  }

  return (
    <Tab.Container activeKey={activeTab} onSelect={(k) => setActiveTab(k || 'banks')}>
      <div className="d-flex align-items-center gap-3 border-bottom px-3 pt-2">
        {activeTab !== 'banks' && (
          <BackButton onClick={() => setActiveTab('banks')} text="Back to Banks" className="mb-2" />
        )}
        <Nav variant="tabs" className="border-bottom-0 flex-grow-1">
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
      </div>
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
