'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Row, Col } from 'react-bootstrap'
import { showToast } from '@/utils/toast'
import { itemApi } from '../../item/utils/itemApi'
import StatTile from '../../warehouse-management/components/dashboard/StatTile'
import RankedBarChart from '../../warehouse-management/components/dashboard/RankedBarChart'
import CollapsibleDashboardSection from '@/components/dashboard/CollapsibleDashboardSection'
import SmoothCollapse from '@/components/ui/SmoothCollapse'

const fmtInt = (v) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Number(v || 0))

/**
 * CategoryAnalyticsStrip — minimal analytics for the category / sub-category
 * listing pages. Reuses the existing item-analytics endpoints (category-summary +
 * item-type-distribution) to show catalogue KPIs and how items distribute across
 * categories (where items sit). Collapsible so the list stays the focus.
 *
 * @param {string} companyId
 * @param {string} [title]
 * @param {function} [onCategorySelect]  deep-select a category bar (list pages pass a filter setter)
 */
const CategoryAnalyticsStrip = ({
  companyId,
  title = 'Catalogue Analytics',
  open,
  onToggle,
  onClose,
}) => {
  const [categories, setCategories] = useState([])
  const [dist, setDist] = useState(null)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    if (!companyId) { setCategories([]); setDist(null); return }
    setLoading(true)
    try {
      const [cat, d] = await Promise.all([
        itemApi.getCategorySummary(companyId).catch(() => []),
        itemApi.getItemTypeDistribution(companyId).catch(() => null),
      ])
      setCategories(cat || [])
      setDist(d)
    } catch (e) {
      showToast(e.message || 'Failed to load catalogue analytics.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId])

  useEffect(() => { load() }, [load])

  const barData = useMemo(
    () => [...categories]
      .sort((a, b) => (b.total_items || 0) - (a.total_items || 0))
      .slice(0, 8)
      .map((c) => ({ label: c.category_name, value: c.total_items, id: c.category_id })),
    [categories]
  )

  if (!companyId) return null

  const totalItems = dist?.total_items ?? categories.reduce((s, c) => s + (c.total_items || 0), 0)

  return (
    <SmoothCollapse in={open !== undefined ? open : true}>
      <CollapsibleDashboardSection
        title={title}
      icon="solar:chart-square-bold"
      iconVariant="primary"
      storageKey="inv-cat-analytics"
      defaultOpen={open !== undefined ? open : false}
      open={open}
      onToggle={onClose || onToggle}
      loading={loading && categories.length === 0}
      loadingText="Loading catalogue analytics…"
    >
      <Row className="align-items-stretch g-3">
        <Col md={5} className="d-flex">
          <Row className="g-3 flex-fill">
            <Col sm={6} md={12} xl={6}><StatTile label="Total Categories" value={fmtInt(categories.length)} icon="solar:widget-4-broken" variant="primary" compact/></Col>
            <Col sm={6} md={12} xl={6}><StatTile label="Total Active Items" value={fmtInt(totalItems)} icon="solar:box-broken" variant="info" compact/></Col>
            <Col sm={6} md={12} xl={6}><StatTile label="Stock Items" value={fmtInt(dist?.stock_items)} icon="solar:archive-check-broken" variant="success" sub={`${fmtInt(dist?.service_items)} service`} compact/></Col>
            <Col sm={6} md={12} xl={6}><StatTile label="Producible / Tools" value={`${fmtInt(dist?.producible_items)} / ${fmtInt(dist?.tool_items)}`} icon="solar:shield-check-broken" variant="secondary" compact/></Col>
          </Row>
        </Col>

        <Col md={7}>
          <RankedBarChart
            title="Items per Category"
            icon="solar:pie-chart-2-broken"
            data={barData}
            color="#4f46e5"
            valueFormatter={fmtInt}
            labelFormatter={fmtInt}
          />
        </Col>
      </Row>
    </CollapsibleDashboardSection>
    </SmoothCollapse>
  )
}

export default CategoryAnalyticsStrip
