'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Badge, Card, CardBody, Col, Row } from 'react-bootstrap'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import CardTabs from '@/components/ui/CardTabs'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { usePageSetup } from '../utils/usePageSetup'
import { vendorApi } from '../utils/vendorApi'
import { CapsuleList, capabilityToCapsule } from '../components/Capsules'
import VendorModal from '../modals/VendorModal'
import VendorTypesTab from './VendorTypesTab'
import VendorCapabilitiesTab from './VendorCapabilitiesTab'

const VendorDetailPage = () => {
  const { id } = useParams()
  const searchParams = useSearchParams()
  const router = useRouter()
  const { uiPermissions } = usePageSetup()
  const companyId = searchParams.get('company') || ''

  const [vendor, setVendor] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('types')

  const editModal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setVendor(await vendorApi.vendors.detail(id, companyId))
    } catch (error) {
      showToast(error.message || 'Failed to load vendor', 'danger')
    } finally {
      setLoading(false)
    }
  }, [id, companyId])

  useEffect(() => {
    load()
  }, [load])

  const typeCapsules = useMemo(
    () =>
      (vendor?.type_assignments || []).map((assignment) => ({
        key: assignment.id,
        label: assignment.vendor_type_name,
        variant: 'info',
        icon: 'solar:tag-broken',
      })),
    [vendor],
  )

  const capabilityCapsules = useMemo(
    () => (vendor?.capabilities || []).map(capabilityToCapsule),
    [vendor],
  )

  const tabs = useMemo(
    () => [
      {
        eventKey: 'types',
        label: 'Types',
        icon: 'solar:tag-broken',
        badge: vendor?.type_assignments?.length || 0,
      },
      {
        eventKey: 'capabilities',
        label: 'Capabilities',
        icon: 'solar:box-broken',
        badge: vendor?.capabilities?.length || 0,
      },
    ],
    [vendor],
  )

  if (loading) {
    return <LoadingComponent subName="Vendor Management" title="Vendor" message="Loading..." />
  }

  if (!vendor) {
    return <div className="p-4 text-muted">Vendor not found.</div>
  }

  const headerRecord = {
    id: vendor.id,
    name: vendor.vendor_name,
    status: vendor.is_active ? 'ACTIVE' : 'INACTIVE',
    status_display: vendor.is_active ? 'Active' : 'Inactive',
  }
  const headerCan = {
    update: uiPermissions.canUpdate,
    auditView: uiPermissions.canAuditView,
  }
  const headerSubTitle = [vendor.vendor_code, vendor.company_name].filter(Boolean).join(' · ')

  return (
    <>
      <PageTitle title="Vendor Details" subName="Vendor Management" />

      <DetailsPageHeader
        record={headerRecord}
        can={headerCan}
        api={vendorApi.vendors}
        modelName="Vendor"
        title={
          <div className="d-flex align-items-center gap-2">
            <span>{vendor.vendor_name}</span>
            {vendor.is_a_foreign_supplier ? (
              <Badge bg="soft-warning" className="text-warning">
                Foreign
              </Badge>
            ) : (
              <Badge bg="soft-secondary" className="text-secondary">
                Local
              </Badge>
            )}
          </div>
        }
        subTitle={headerSubTitle}
        onBack={() => router.push(`/vendor-management/vendors?company=${companyId}`)}
        actions={['edit', 'history']}
        isEditing={false}
        setIsEditing={(shouldEdit) => {
          if (shouldEdit) editModal.show()
        }}
        canUpdate={uiPermissions.canUpdate}
        canHistory={uiPermissions.canAuditView}
        showDelete={false}
        historyFetchData={() => vendorApi.vendors.history(id, companyId)}
        historyModelName={`Vendor: ${vendor.vendor_name}`}
        editLabel="Edit Vendor"
      />

      <Row className="gy-3">
        <Col xs={12}>
          <DetailsCard title="Overview">
            <DetailsField label="Contact No" value={vendor.contact_no} fontMonospace />
            <DetailsField label="Email" value={vendor.email} />
            <DetailsField label="Representative" value={vendor.representative} />
            <DetailsField label="Country" value={vendor.country} />
            <DetailsField label="Office Address" value={vendor.office_address} xl={6} lg={8} sm={12} />
            <DetailsField label="Bank" value={vendor.bank_name} />
            <DetailsField label="Branch" value={vendor.branch_name} />
            <DetailsField label="Account Name" value={vendor.account_name} />
            <DetailsField label="Account No" value={vendor.account_no} fontMonospace />
            <DetailsField label="Routing No" value={vendor.bank_routing_no} fontMonospace />
            <DetailsField label="TIN" value={vendor.tin_no} fontMonospace />
            <DetailsField label="BIN" value={vendor.bin_no} fontMonospace />

            <DetailsField label="Types" xl={12} lg={12} sm={12}>
              <CapsuleList items={typeCapsules} variant="info" emptyText="No types assigned" />
            </DetailsField>
            <DetailsField label="Delivers" xl={12} lg={12} sm={12}>
              <CapsuleList items={capabilityCapsules} emptyText="Nothing tagged yet" />
            </DetailsField>
          </DetailsCard>
        </Col>

        <Col xs={12}>
          <Card className="border-0 shadow-sm">
            <CardTabs tabs={tabs} activeKey={activeTab} onSelect={setActiveTab} />
            <CardBody className="p-3">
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
        </Col>
      </Row>

      <VendorModal
        show={editModal.open}
        onHide={editModal.hide}
        companyId={companyId}
        vendor={vendor}
        onSaved={() => {
          editModal.hide()
          load()
        }}
      />
    </>
  )
}

export default VendorDetailPage
