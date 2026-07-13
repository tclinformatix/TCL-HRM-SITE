'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useParams, useSearchParams, useRouter } from 'next/navigation'
import { Card, CardBody, Col, Row, Badge } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import CardTabs from '@/components/ui/CardTabs'
import AppButton from '@/components/ui/AppButton'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { usePageSetup } from '../utils/usePageSetup'
import { vendorApi } from '../utils/vendorApi'
import { CapsuleList, capabilityToCapsule } from '../components/Capsules'
import VendorModal from '../modals/VendorModal'
import VendorTypesTab from './VendorTypesTab'
import VendorCapabilitiesTab from './VendorCapabilitiesTab'

const Field = ({ label, value }) => (
  <Col xl={3} lg={4} sm={6} className="mb-3">
    <div className="text-muted fs-12">{label}</div>
    <div className="text-dark fs-13 fw-semibold">{value || '—'}</div>
  </Col>
)

const VendorDetailPage = () => {
  const { id } = useParams()
  const searchParams = useSearchParams()
  const router = useRouter()
  const { uiPermissions } = usePageSetup()
  const companyId = searchParams.get('company') || ''

  const [vendor, setVendor] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')

  const editModal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setVendor(await vendorApi.vendors.detail(id, companyId))
    } catch (err) {
      showToast(err.message || 'Failed to load vendor', 'danger')
    } finally {
      setLoading(false)
    }
  }, [id, companyId])

  useEffect(() => { load() }, [load])

  const typeCapsules = useMemo(
    () => (vendor?.type_assignments || []).map((a) => ({
      key: a.id, label: a.vendor_type_name, variant: 'info', icon: 'solar:tag-broken',
    })),
    [vendor],
  )
  const capabilityCapsules = useMemo(
    () => (vendor?.capabilities || []).map(capabilityToCapsule),
    [vendor],
  )

  const tabs = useMemo(
    () => [
      { eventKey: 'overview', label: 'Overview', icon: 'solar:document-text-broken' },
      { eventKey: 'types', label: 'Types', icon: 'solar:tag-broken', badge: vendor?.type_assignments?.length || 0 },
      { eventKey: 'capabilities', label: 'Capabilities', icon: 'solar:box-broken', badge: vendor?.capabilities?.length || 0 },
    ],
    [vendor],
  )

  if (loading) return <LoadingComponent subName="Vendor Management" title="Vendor" message="Loading…" />
  if (!vendor) return <div className="p-4 text-muted">Vendor not found.</div>

  return (
    <>
      <PageTitle title={vendor.vendor_name} subName="Vendor Management" />

      <Card className="mb-3 border-0 shadow-sm">
        <CardBody className="p-3">
          <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
            <div>
              <div className="d-flex align-items-center gap-2 mb-1">
                <h5 className="mb-0">{vendor.vendor_name}</h5>
                {vendor.vendor_code && (
                  <Badge bg="soft-secondary" className="text-secondary font-monospace">{vendor.vendor_code}</Badge>
                )}
                {vendor.is_a_foreign_supplier
                  ? <Badge bg="soft-warning" className="text-warning">Foreign</Badge>
                  : <Badge bg="soft-secondary" className="text-secondary">Local</Badge>}
                {vendor.is_active
                  ? <Badge bg="soft-success" className="text-success">Active</Badge>
                  : <Badge bg="soft-danger" className="text-danger">Inactive</Badge>}
              </div>
              <div className="text-muted fs-12">{vendor.company_name}</div>
            </div>
            <div className="d-flex gap-2">
              <AppButton
                variant="outline-secondary"
                icon="solar:arrow-left-broken"
                onClick={() => router.push(`/vendor-management/vendors?company=${companyId}`)}
              >
                Back
              </AppButton>
              <AppButton
                variant="warning"
                icon="solar:pen-2-broken"
                disabled={!uiPermissions.canUpdate}
                onClick={editModal.show}
              >
                Edit Vendor
              </AppButton>
            </div>
          </div>

          {/* capsule strip — the at-a-glance summary */}
          <Row className="mt-3 gy-2">
            <Col md={12}>
              <div className="text-muted fs-12 mb-1">Types</div>
              <CapsuleList items={typeCapsules} variant="info" emptyText="No types assigned" />
            </Col>
            <Col md={12}>
              <div className="text-muted fs-12 mb-1">Delivers</div>
              <CapsuleList items={capabilityCapsules} emptyText="Nothing tagged yet" />
            </Col>
          </Row>
        </CardBody>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardTabs tabs={tabs} activeKey={activeTab} onSelect={setActiveTab} />
        <CardBody className="p-0">
          {activeTab === 'overview' && (
            <Row className="p-3 gy-3 gx-3">
              <Field label="Contact No" value={vendor.contact_no} />
              <Field label="Email" value={vendor.email} />
              <Field label="Representative" value={vendor.representative} />
              <Field label="Country" value={vendor.country} />
              <Field label="Office Address" value={vendor.office_address} />
              <Field label="Bank" value={vendor.bank_name} />
              <Field label="Branch" value={vendor.branch_name} />
              <Field label="Account Name" value={vendor.account_name} />
              <Field label="Account No" value={vendor.account_no} />
              <Field label="Routing No" value={vendor.bank_routing_no} />
              <Field label="TIN" value={vendor.tin_no} />
              <Field label="BIN" value={vendor.bin_no} />
            </Row>
          )}

          {activeTab === 'types' && (
            <VendorTypesTab
              vendorId={id}
              companyId={companyId}
              assignments={vendor.type_assignments || []}
              can={uiPermissions}
              onChanged={load}
            />
          )}

          {activeTab === 'capabilities' && (
            <VendorCapabilitiesTab
              vendorId={id}
              companyId={companyId}
              capabilities={vendor.capabilities || []}
              can={uiPermissions}
              onChanged={load}
              onEditTags={editModal.show}
            />
          )}
        </CardBody>
      </Card>

      <VendorModal
        show={editModal.open}
        onHide={editModal.hide}
        companyId={companyId}
        vendor={vendor}
        onSaved={() => { editModal.hide(); load() }}
      />
    </>
  )
}

export default VendorDetailPage
