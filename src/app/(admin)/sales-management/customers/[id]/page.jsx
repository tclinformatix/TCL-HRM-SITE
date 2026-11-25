'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Badge, Card, CardBody, Col, Row, Table } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import CardTabs from '@/components/ui/CardTabs'
import KpiTile from '@/components/ui/KpiTile'
import StatusBadge from '@/components/ui/StatusBadge'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import CustomerModal from '../modals/CustomerModal'
import CreditHoldModal from '../modals/CreditHoldModal'
import { customerApi } from '../utils/customerApi'
import { ADDRESS_TYPES, balanceText, money } from '../utils/helper'
import { usePageSetup } from '../utils/usePageSetup'

/** Generic rows of a Customer 360 section: whatever columns the backend section returns. */
const SectionTable = ({ rows }) => {
  if (!rows?.length) return <div className="text-muted text-center py-4 fs-13">Nothing here yet.</div>
  const keys = Object.keys(rows[0]).filter((k) => k !== 'id')
  return (
    <div className="table-responsive">
      <Table bordered hover className="align-middle fs-13 mb-0">
        <thead className="table-light">
          <tr>{keys.map((k) => <th key={k} className="fs-12 text-capitalize">{k.replace(/_/g, ' ')}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.id || i}>
              {keys.map((k) => (
                <td key={k}>
                  {k === 'status' ? <StatusBadge value={row[k]} />
                    : typeof row[k] === 'number' || /^-?\d+\.\d+$/.test(String(row[k] ?? ''))
                      ? <span className="font-monospace">{money(row[k])}</span>
                      : String(row[k] ?? '—')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  )
}

const CustomerDetailPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const company = searchParams.get('company') || ''
  const { uiPermissions, permissionsLoading } = usePageSetup()

  const [customer, setCustomer] = useState(null)
  const [overview, setOverview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('contacts')
  const editModal = useModal()
  const holdModal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [detail, summary] = await Promise.all([customerApi.customers.detail(id), customerApi.customers.overview(id)])
      setCustomer(detail?.data || null)
      setOverview(summary?.data || null)
    } catch (err) {
      showToast(err.message || 'Failed to load customer', 'danger')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => { load() }, [load])

  const credit = overview?.credit
  const tabs = useMemo(() => [
    { eventKey: 'contacts', label: 'Contacts', icon: 'solar:phone-calling-broken', badge: customer?.contacts?.length || 0 },
    { eventKey: 'addresses', label: 'Addresses', icon: 'solar:map-point-broken', badge: customer?.addresses?.length || 0 },
    ...(overview?.sections || []).map((s) => ({ eventKey: s.key, label: s.label, icon: 'solar:document-text-broken', badge: s.rows.length })),
  ], [customer, overview])

  if (permissionsLoading || loading) return <LoadingComponent subName="Sales Management" title="Customer" message="Loading..." />
  if (!customer) return <div className="p-4 text-muted">Customer not found.</div>

  const exposure = Number(credit?.total || 0)
  const limit = Number(credit?.credit_limit || 0)
  const ledger = credit?.parts?.find((p) => p.key === 'ledger')?.amount
  const section = overview?.sections?.find((s) => s.key === activeTab)

  return (
    <PageAccessGuard featureName="customers" requiredAction="view">
      <PageTitle title="Customer Details" subName="Sales Management" />

      <DetailsPageHeader
        record={{
 id: customer.id,
name: customer.customer_name,
status: customer.is_active ? 'ACTIVE' : 'INACTIVE',
          status_display: customer.is_active ? 'Active' : 'Inactive' 
}}
        can={{ update: uiPermissions.canUpdate, auditView: uiPermissions.canAuditView }}
        modelName="Customer"
        title={
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span>{customer.customer_name}</span>
            <Badge bg="soft-info" className="text-info">{customer.customer_type_display}</Badge>
            {customer.credit_hold && <Badge bg="soft-danger" className="text-danger">Credit hold</Badge>}
          </div>
        }
        subTitle={[customer.customer_code, customer.customer_group_name].filter(Boolean).join(' · ')}
        onBack={() => router.push(`/sales-management/customers?company=${company}`)}
        actions={['edit', 'history']}
        isEditing={false}
        setIsEditing={(open) => { if (open) editModal.show() }}
        canUpdate={uiPermissions.canUpdate}
        canHistory={uiPermissions.canAuditView}
        showDelete={false}
        historyFetchData={() => customerApi.customers.history(id)}
        historyModelName={`Customer: ${customer.customer_name}`}
        editLabel="Edit Customer"
        extraDropdownItems={[{
          id: 'credit-hold',
          label: customer.credit_hold ? 'Release Credit Hold' : 'Put On Credit Hold',
          icon: customer.credit_hold ? 'solar:lock-unlocked-broken' : 'solar:lock-keyhole-broken',
          iconColor: customer.credit_hold ? 'text-success' : 'text-danger',
          visible: uiPermissions.canCreditHold,
          onClick: holdModal.show,
        }]}
      />

      <Row className="g-3 mb-3">
        <Col sm={6} xl={3}><KpiTile label="Credit Limit" value={money(limit)} icon="solar:card-2-broken" variant="primary" /></Col>
        <Col sm={6} xl={3}><KpiTile label="Receivable Balance" value={balanceText(ledger)} icon="solar:wallet-money-broken" variant="info" sub="Posted and pending vouchers" /></Col>
        <Col sm={6} xl={3}><KpiTile label="Total Exposure" value={money(exposure)} icon="solar:chart-2-broken" variant={exposure > limit ? 'danger' : 'warning'} sub={`${(credit?.parts || []).length} source(s)`} /></Col>
        <Col sm={6} xl={3}>
          {customer.credit_hold
            ? <KpiTile label="Available Credit" value="On hold" icon="solar:lock-keyhole-broken" variant="danger" sub="Orders and deliveries are blocked" />
            : <KpiTile label="Available Credit" value={money(credit?.available)} icon="solar:shield-check-broken" variant={Number(credit?.available) < 0 ? 'danger' : 'success'} />}
        </Col>
      </Row>

      <Row className="gy-3">
        <Col lg={6}>
          <DetailsCard title="Profile" className="h-100">
            <DetailsField label="Code" value={customer.customer_code} fontMonospace xl={6} lg={6} />
            <DetailsField label="Trade Name" value={customer.trade_name} xl={6} lg={6} />
            <DetailsField label="Phone" value={customer.contact_no} xl={6} lg={6} />
            <DetailsField label="Email" value={customer.email} xl={6} lg={6} />
            <DetailsField label="Website" value={customer.website} xl={6} lg={6} />
            <DetailsField label="Sister Company" value={customer.intercompany_company_name} xl={6} lg={6} />
            <DetailsField label="Notes" value={customer.notes} xl={12} lg={12} sm={12} />
          </DetailsCard>
        </Col>
        <Col lg={6}>
          <DetailsCard title="Commercial, Credit & Tax" className="h-100">
            <DetailsField label="Payment Term" value={customer.payment_term_name} xl={6} lg={6} />
            <DetailsField label="Currency" value={customer.currency_code || 'Base currency'} xl={6} lg={6} />
            <DetailsField label="Salesperson" value={customer.salesperson_name} xl={6} lg={6} />
            <DetailsField label="Receivable Account" value={customer.ar_account_name || 'Group / configured'} xl={6} lg={6} />
            <DetailsField label="BIN" value={customer.bin_no} fontMonospace xl={6} lg={6} />
            <DetailsField label="TIN" value={customer.tin_no} fontMonospace xl={6} lg={6} />
            <DetailsField label="Default VAT" value={customer.default_tax_code_name} xl={6} lg={6} />
            <DetailsField label="Withholds" value={[customer.vds_applicable && 'VDS', customer.ait_applicable && 'AIT'].filter(Boolean).join(', ') || 'Nothing'} xl={6} lg={6} />
            {customer.credit_hold && <DetailsField label="Hold Reason" value={customer.credit_hold_reason} xl={12} lg={12} sm={12} />}
          </DetailsCard>
        </Col>

        <Col xs={12}>
          <Card className="border-0 shadow-sm">
            <CardTabs tabs={tabs} activeKey={activeTab} onSelect={setActiveTab} />
            <CardBody className="p-3">
              {activeTab === 'contacts' && (
                <SectionTable rows={(customer.contacts || []).map((c) => ({ name: c.name, designation: c.designation, phone: c.phone, email: c.email, primary: c.is_primary ? 'Yes' : '' }))} />
              )}
              {activeTab === 'addresses' && (
                <SectionTable rows={(customer.addresses || []).map((a) => ({ type: ADDRESS_TYPES.find((t) => t.value === a.address_type)?.label || a.address_type, label: a.label, address: [a.address_line, a.city, a.country].filter(Boolean).join(', '), project: a.project_name || '', default: a.is_default ? 'Yes' : '' }))} />
              )}
              {section && <SectionTable rows={section.rows} />}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <CustomerModal show={editModal.open} onHide={editModal.hide} companyId={company || customer.company} customer={customer}
        onSaved={() => { editModal.hide(); load() }} />
      <CreditHoldModal show={holdModal.open} onHide={holdModal.hide} customer={customer}
        onSaved={() => { holdModal.hide(); load() }} />
    </PageAccessGuard>
  )
}

export default CustomerDetailPage
