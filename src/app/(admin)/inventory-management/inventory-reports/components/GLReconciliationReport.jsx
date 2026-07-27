'use client'

import { useCallback, useEffect, useState } from 'react'
import { Row, Col, Alert } from 'react-bootstrap'
import Link from 'next/link'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import FilterContainer from '@/components/ui/FilterContainer'
import { showToast } from '@/utils/toast'
import { glReconciliationApi } from '../../gl-reconciliation/utils/glReconciliationApi'
import ThreeWayBridge from '../../gl-reconciliation/components/ThreeWayBridge'
import VarianceWaterfall from '../../gl-reconciliation/components/VarianceWaterfall'

/**
 * GLReconciliationReport — the read-only view of the reconciliation position inside
 * Inventory Reports.
 *
 * This used to be a two-box bridge showing a single difference and a red badge, with
 * nothing behind it. It now renders the same three-way tie-out and variance
 * decomposition as the reconciliation workspace, and points at that workspace for
 * anything that needs an action — reports read, they do not remediate.
 */
const GLReconciliationReport = ({ companyId, companyOptions, onCompanyChange }) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    if (!companyId) {
      setData(null)
      return
    }
    setLoading(true)
    try {
      setData(await glReconciliationApi.preview(companyId))
    } catch (e) {
      showToast(e.message || 'Failed to load GL reconciliation.', 'danger')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [companyId])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="p-3">
      <FilterContainer activeFilterCount={0} appliedFilters={[]} onRemoveFilter={() => {}}>
        <Row className="g-2 align-items-end">
          <Col xs={12} sm={6} md={4}>
            <UniversalSearchableDropdown
              className="w-100"
              options={companyOptions}
              value={companyId}
              label="Company"
              required
              onChange={(e) => onCompanyChange(e.target.value)}
              placeholder="Select company…"
              showIcon={false}
            />
          </Col>
          <Col xs={12} sm={6} md={4}>
            <Link href={`/inventory-management/gl-reconciliation?company=${companyId || ''}`} className="btn btn-soft-primary rounded-3 w-100">
              <IconifyIcon icon="solar:scale-broken" className="fs-16 me-1" />
              Open the reconciliation workspace
            </Link>
          </Col>
        </Row>
      </FilterContainer>

      {!companyId ? (
        <div className="text-center py-5 text-muted">Select a company to load GL reconciliation.</div>
      ) : loading && !data ? (
        <div className="text-center py-5 text-muted">
          <div className="spinner-border spinner-border-sm me-2" /> Rebuilding both sides…
        </div>
      ) : data ? (
        <div className="d-flex flex-column gap-3">
          <ThreeWayBridge figures={data.figures} />
          <VarianceWaterfall buckets={data.buckets} figures={data.figures} companyId={companyId} />
          <Alert variant="soft-secondary" className="border-0 fs-12 d-flex gap-2 mb-0">
            <IconifyIcon icon="solar:info-square-bold" className="fs-16 flex-shrink-0 mt-1 text-primary" />
            <span>
              This is the live position. To sign a period off, or to raise the correcting documents for anything above, use the reconciliation
              workspace — a reconciliation explains the gap and links to the documents that fix it, it never posts a balancing entry.
            </span>
          </Alert>
        </div>
      ) : (
        <div className="text-center py-5 text-muted">No reconciliation data.</div>
      )}
    </div>
  )
}

export default GLReconciliationReport
