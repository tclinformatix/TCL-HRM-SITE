'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useSearchParams, useRouter } from 'next/navigation'
import { Card, CardBody, Col, Row, Tab, Tabs, Button, Badge } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import { usePageSetup } from '../utils/usePageSetup'
import { vendorApi } from '../utils/vendorApi'
import VendorTypesTab from './VendorTypesTab'
import VendorCapabilitiesTab from './VendorCapabilitiesTab'

const Field = ({ label, value }) => (
  <Col md={4} className="mb-2">
    <div className="small text-muted">{label}</div>
    <div>{value || <span className="text-muted">—</span>}</div>
  </Col>
)

const VendorDetailPage = () => {
  const { id } = useParams()
  const searchParams = useSearchParams()
  const router = useRouter()
  const { showAlert } = usePageSetup()
  const companyId = searchParams.get('company') || ''

  const [vendor, setVendor] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await vendorApi.vendors.detail(id, companyId)
      setVendor(data)
    } catch (err) {
      showAlert(err.message || 'Failed to load vendor', 'danger')
    } finally {
      setLoading(false)
    }
  }, [id, companyId, showAlert])

  useEffect(() => { load() }, [load])

  if (loading) return <LoadingComponent subName="Vendor Management" title="Vendor" message="Loading…" />
  if (!vendor) return <div className="p-4">Vendor not found.</div>

  return (
    <>
      <PageTitle title={vendor.vendor_name} subName="Vendor Management" />
      <div className="mb-2">
        <Button size="sm" variant="outline-secondary" onClick={() => router.push(`/vendor-management/vendors?company=${companyId}`)}>← Back to vendors</Button>
      </div>
      <Row>
        <Col xl={12}>
          <Card>
            <CardBody>
              <div className="d-flex justify-content-between align-items-start mb-3">
                <div>
                  <h5 className="mb-1">
                    {vendor.vendor_name}{' '}
                    {vendor.vendor_code && <Badge bg="secondary">{vendor.vendor_code}</Badge>}
                  </h5>
                  <div>
                    {vendor.is_a_foreign_supplier ? <Badge bg="warning" className="me-1">Foreign</Badge> : <Badge bg="secondary" className="me-1">Local</Badge>}
                    {vendor.is_active ? <Badge bg="success">Active</Badge> : <Badge bg="danger">Inactive</Badge>}
                  </div>
                </div>
              </div>

              <Tabs defaultActiveKey="overview" className="mb-3">
                <Tab eventKey="overview" title="Overview">
                  <Row>
                    <Field label="Contact No" value={vendor.contact_no} />
                    <Field label="Email" value={vendor.email} />
                    <Field label="Representative" value={vendor.representative} />
                    <Field label="Country" value={vendor.country} />
                    <Field label="Office Address" value={vendor.office_address} />
                    <Field label="Company" value={vendor.company_name} />
                    <Field label="Bank" value={vendor.bank_name} />
                    <Field label="Branch" value={vendor.branch_name} />
                    <Field label="Account Name" value={vendor.account_name} />
                    <Field label="Account No" value={vendor.account_no} />
                    <Field label="Routing No" value={vendor.bank_routing_no} />
                    <Field label="TIN" value={vendor.tin_no} />
                    <Field label="BIN" value={vendor.bin_no} />
                  </Row>
                </Tab>
                <Tab eventKey="types" title={`Types (${vendor.type_assignments?.length || 0})`}>
                  <VendorTypesTab vendorId={id} companyId={companyId} assignments={vendor.type_assignments || []} onChanged={load} showAlert={showAlert} />
                </Tab>
                <Tab eventKey="capabilities" title={`Capabilities (${vendor.capabilities?.length || 0})`}>
                  <VendorCapabilitiesTab vendorId={id} companyId={companyId} capabilities={vendor.capabilities || []} onChanged={load} showAlert={showAlert} />
                </Tab>
              </Tabs>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
  )
}

export default VendorDetailPage
