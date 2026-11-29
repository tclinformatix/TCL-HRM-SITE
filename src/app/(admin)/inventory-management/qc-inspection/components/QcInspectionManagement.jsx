'use client'

import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import { Tab, Nav } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import useTabState from '@/hooks/useTabState'
import QcTab from './QcTab'
import DebitNoteTab from './DebitNoteTab'
import { qcApi } from '../utils/qcApi'
import BackButton from '@/components/ui/BackButton'
import AccessDeniedView from '@/components/guards/AccessDeniedView'

const QcInspectionManagement = ({ uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const [companies, setCompanies] = useState([])
  const [selectedCompany, setSelectedCompany] = useState(() => searchParams.get('company') || '')
  const [initLoading, setInitLoading] = useState(true)

  const firstAuthorizedTab = useMemo(() => {
    if (uiPermissions.qc.canView) return 'qc'
    if (uiPermissions.debitNote.canView) return 'debit-note'
    return 'qc'
  }, [uiPermissions])

  const [activeTab, setActiveTab] = useTabState('tab', firstAuthorizedTab)
  const [lastValidTab, setLastValidTab] = useState('')

  useEffect(() => {
    if (activeTab && uiPermissions[activeTab === 'qc' ? 'qc' : 'debitNote']?.canView) {
      setLastValidTab(activeTab)
    }
  }, [activeTab, uiPermissions])

  // Clear tab-specific filters when the active tab changes
  const lastTabRef = useRef(activeTab)
  useEffect(() => {
    if (lastTabRef.current !== activeTab) {
      lastTabRef.current = activeTab
      patchUrl({}, ['status', 'grn', 'supplier', 'reason_type', 'date_from', 'date_to', 'search', 'page'])
    }
  }, [activeTab, patchUrl])

  const handleTabSelect = useCallback((tabName) => {
    setActiveTab(tabName)
  }, [setActiveTab])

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
        const data = await qcApi.getUtils({ static: 'true' })
        const list = data.companies || []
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
    patchUrl({ company: value }, ['page', 'page_size', 'search', 'status', 'grn', 'supplier', 'reason_type', 'date_from', 'date_to'])
  }

  if (initLoading) {
    return <LoadingComponent subName="Inventory" title="Quality Control Inspection" message="Loading companies…" />
  }

  return (
    <Tab.Container activeKey={activeTab} onSelect={(k) => handleTabSelect(k || 'qc')}>
      {activeTab !== 'qc' && uiPermissions.qc.canView && (
        <div className="px-3 pt-3">
          <BackButton onClick={() => handleTabSelect('qc')} text="Back to QC Inspections" />
        </div>
      )}
      <div className="border-bottom px-3 pt-2">
        <Nav variant="tabs" className="border-bottom-0">
          {uiPermissions.qc.canView && (
            <Nav.Item>
              <Nav.Link eventKey="qc" className="d-inline-flex align-items-center gap-1">
                <IconifyIcon icon="solar:checklist-broken" /> QC Inspection
              </Nav.Link>
            </Nav.Item>
          )}
          {uiPermissions.debitNote.canView && (
            <Nav.Item>
              <Nav.Link eventKey="debit-note" className="d-inline-flex align-items-center gap-1">
                <IconifyIcon icon="solar:document-text-broken" /> Debit Note
              </Nav.Link>
            </Nav.Item>
          )}
        </Nav>
      </div>
      <Tab.Content>
        <Tab.Pane eventKey="qc" mountOnEnter unmountOnExit>
          {uiPermissions.qc.canView ? (
            <QcTab
              companyId={selectedCompany}
              companyOptions={companyOptions}
              onCompanyChange={handleCompanyChange}
              uiPermissions={uiPermissions.qc}
              showAlert={showAlert}
            />
          ) : (
            <AccessDeniedView tabName="QC Inspection" onBack={() => handleTabSelect(lastValidTab || firstAuthorizedTab)} />
          )}
        </Tab.Pane>
        <Tab.Pane eventKey="debit-note" mountOnEnter unmountOnExit>
          {uiPermissions.debitNote.canView ? (
            <DebitNoteTab
              companyId={selectedCompany}
              companyOptions={companyOptions}
              onCompanyChange={handleCompanyChange}
              uiPermissions={uiPermissions.debitNote}
              showAlert={showAlert}
            />
          ) : (
            <AccessDeniedView tabName="Debit Note" onBack={() => handleTabSelect(lastValidTab || firstAuthorizedTab)} />
          )}
        </Tab.Pane>
      </Tab.Content>
    </Tab.Container>
  )
}

export default QcInspectionManagement
