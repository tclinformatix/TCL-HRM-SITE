'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { Row, Col, Form } from 'react-bootstrap'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useUrlFilter from '@/hooks/useUrlFilter'
import VendorBillTableSection from './VendorBillTableSection'
import { vendorBillApi } from '../utils/vendorBillApi'
import { toArray, toOpt } from '../utils/helper'

/**
 * Vendor Bill shell. The selected company scopes the supplier dropdown that drives
 * the create flow. NOTE: the bill register endpoint is not company-filtered on the
 * backend, so it lists all bills; use the status/supplier filters to narrow.
 */
const VendorBillManagement = ({ uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const [companies, setCompanies] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [initLoading, setInitLoading] = useState(true)

  const companyId = searchParams.get('company') || ''

  useEffect(() => {
    ;(async () => {
      try {
        const data = await vendorBillApi.lookups.companies()
        // Module lookup returns { results: [{ id, label }] } → normalize to { id, company_name }.
        const list = toArray(data?.results ?? data?.companies ?? data)
          .map((c) => ({
 id: c.id,
company_name: c.company_name || c.label 
}))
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

  useEffect(() => {
    if (!companyId) return
    ;(async () => {
      try {
        const res = await vendorBillApi.lookups.suppliers(companyId)
        // Module lookup returns { results: [{ id, label }] } → normalize to { id, supplier_name }.
        setSuppliers(toArray(res?.results ?? res?.data ?? res)
          .map((s) => ({
 id: s.id,
supplier_name: s.supplier_name || s.label 
})))
      } catch (err) {
        showAlert(err.message || 'Failed to load suppliers', 'danger')
      }
    })()
  }, [companyId]) // eslint-disable-line react-hooks/exhaustive-deps

  const companyOptions = useMemo(
    () => toOpt(companies, (c) => String(c.id), (c) => c.company_name),
    [companies],
  )

  const onCompany = useCallback((value) => patchUrl({ company: value }), [patchUrl])

  if (initLoading) {
    return <LoadingComponent subName="Procurement" title="Vendor Bills" message="Loading companies…" />
  }

  return (
    <div>
      <div className="p-3 border-bottom bg-light-subtle">
        <Row className="g-2 align-items-end">
          <Col md={4}>
            <Form.Label className="small text-muted mb-1">Company (scopes supplier list)</Form.Label>
            <Form.Select value={companyId} onChange={(e) => onCompany(e.target.value)}>
              {companyOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Form.Select>
          </Col>
        </Row>
      </div>

      <VendorBillTableSection
        companyId={companyId}
        suppliers={suppliers}
        uiPermissions={uiPermissions}
        showAlert={showAlert}
      />
    </div>
  )
}

export default VendorBillManagement
