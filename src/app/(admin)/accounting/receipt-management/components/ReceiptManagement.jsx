'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { Row, Col, Form } from 'react-bootstrap'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useUrlFilter from '@/hooks/useUrlFilter'
import ReceiptTableSection from './ReceiptTableSection'
import { receiptApi } from '../utils/receiptApi'
import { toArray, toOpt } from '../utils/helper'
import CompanyFilter from '@/components/ui/CompanyFilter'

/**
 * Receipt Management shell — customer (AR) collections register.
 * The selected company (`?company=` UUID id) scopes the register and every
 * lookup the create form needs. Approval is maker-checker on the detail page.
 */
const ReceiptManagement = ({ uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const [companies, setCompanies] = useState([])
  const [bankAccounts, setBankAccounts] = useState([])
  const [initLoading, setInitLoading] = useState(true)

  const companyId = searchParams.get('company') || ''

  // Load companies once.
  useEffect(() => {
    ;(async () => {
      try {
        const data = await receiptApi.lookups.companies()
        const list = toArray(data?.companies ?? data)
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

  // Load bank accounts whenever the company changes (shared by the create form).
  useEffect(() => {
    if (!companyId) return
    ;(async () => {
      try {
        const res = await receiptApi.lookups.bankAccounts(companyId)
        setBankAccounts(toArray(res?.results ?? res?.data ?? res))
      } catch (err) {
        showAlert(err.message || 'Failed to load bank accounts', 'danger')
      }
    })()
  }, [companyId]) // eslint-disable-line react-hooks/exhaustive-deps

  const companyOptions = useMemo(
    () => toOpt(companies, (c) => String(c.id), (c) => c.company_name),
    [companies],
  )

  const onCompany = useCallback((value) => patchUrl({ company: value }), [patchUrl])

  if (initLoading) {
    return <LoadingComponent subName="Accounting" title="Receipts" message="Loading companies…" />
  }

  return (
    <div>
      {/* Shared scope bar */}
      <div className="p-3 border-bottom bg-light-subtle">
        <Row className="g-2 align-items-end">
          <Col md={4} className="d-flex flex-column">
            <Form.Label className="small text-muted mb-1">Company</Form.Label>
            <CompanyFilter
              options={companyOptions}
              value={companyId}
              onChange={(e) => onCompany(e.target.value)}
              label={null}
            />
          </Col>
        </Row>
      </div>

      <ReceiptTableSection
        companyId={companyId}
        bankAccounts={bankAccounts}
        uiPermissions={uiPermissions}
        showAlert={showAlert}
      />
    </div>
  )
}

export default ReceiptManagement
