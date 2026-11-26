'use client'

import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * Get fallback icon based on report title/slug if not provided by backend.
 */
const getReportIcon = (report) => {
  const title = (report?.title || '').toLowerCase()
  const slug = (report?.slug || '').toLowerCase()

  // 1. Explicit keyword overrides for known reports to guarantee verified icons
  if (title.includes('ageing') || slug.includes('ageing') || title.includes('aging') || slug.includes('aging')) {
    return 'solar:hourglass-broken'
  }
  if (title.includes('bin') || slug.includes('bin') || title.includes('distribution') || slug.includes('distribution')) {
    return 'solar:map-point-broken'
  }
  if (title.includes('warehouse') || slug.includes('warehouse')) {
    return 'solar:garage-broken'
  }
  if (title.includes('category') || slug.includes('category')) {
    return 'solar:folder-with-files-broken'
  }
  if (title.includes('ledger') || slug.includes('ledger')) {
    return 'solar:clipboard-list-broken'
  }
  if (title.includes('valuation') || slug.includes('valuation')) {
    return 'solar:chart-square-broken'
  }
  if (title.includes('catalogue') || title.includes('item')) {
    return 'solar:box-broken'
  }
  if (title.includes('reconciliation') || title.includes('recon') || slug.includes('recon')) {
    return 'solar:wallet-money-broken'
  }

  // 2. Fall back to backend icon if it looks like a valid namespace icon
  if (report?.icon && report.icon.includes(':')) {
    return report.icon
  }

  return 'solar:document-text-broken'
}

/**
 * ReportCatalogue — the hub's landing view: every report grouped by what
 * question it answers, so a user picks by intent rather than by table name.
 */
const ReportCatalogue = ({ groups = [], onSelect }) => (
  <div className="d-flex flex-column gap-4">
    {groups.filter((group) => (group.reports || []).length > 0).map((group) => (
      <div key={group.key}>
        <div className="d-flex align-items-center gap-2 mb-1">
          <IconifyIcon icon={group.icon} className="fs-20 text-primary" />
          <h5 className="mb-0 fw-bold text-body" style={{ fontFamily: 'Outfit, sans-serif' }}>
            {group.label}
          </h5>
          <span className="badge bg-body-tertiary text-body border">{group.reports.length}</span>
        </div>
        <p className="text-muted fs-13 mb-2">{group.description}</p>
        <Row className="g-2">
          {group.reports.map((report) => (
            <Col key={report.slug} xs={12} md={6} xl={4}>
              <Card
                role="button"
                className="border shadow-none h-100 report-card"
                onClick={() => onSelect(report)}>
                <CardBody className="p-3 d-flex gap-3">
                  <div className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                    style={{ width: 42, height: 42, background: 'rgba(78,121,167,0.12)' }}>
                    <IconifyIcon icon={getReportIcon(report)} className="fs-22 text-primary" />
                  </div>
                  <div>
                    <div className="fw-bold text-body">{report.title}</div>
                    {report.subtitle && <div className="text-muted fs-12">{report.subtitle}</div>}
                    <div className="text-muted fs-13 mt-1">{report.description}</div>
                  </div>
                </CardBody>
              </Card>
            </Col>
          ))}
        </Row>
      </div>
    ))}
  </div>
)

export default ReportCatalogue
