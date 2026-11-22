'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Badge, Button, Card, CardBody, Col, Form, Row, Table } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import CardTabs from '@/components/ui/CardTabs'
import KpiTile from '@/components/ui/KpiTile'
import StatusBadge from '@/components/ui/StatusBadge'
import AppButton from '@/components/ui/AppButton'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { flowRows } from '@/components/sales/intercompanyHelpers'
import RelationModal from '../modals/RelationModal'
import { intercompanyApi } from '../utils/intercompanyApi'

const ACTIONS = ['view', 'create', 'update', 'audit-view', 'audit-view-model']
const accountText = (a) => (a ? `${a.code} - ${a.name}` : '')

const DocLink = ({ href, children }) => (href
  ? <Link href={href} className="font-monospace fw-semibold">{children}</Link>
  : <span className="font-monospace text-muted">{children || '—'}</span>)

const ItemMapTab = ({ relation, canUpdate, onChanged }) => {
  const [lookups, setLookups] = useState(null)
  const [row, setRow] = useState({ seller_item: '', buyer_item: '', buyer_uom: '' })
  const [removing, setRemoving] = useState(null)
  const [saving, setSaving] = useState(false)
  const confirm = useModal()

  useEffect(() => {
    if (!canUpdate) return
    intercompanyApi.lookups(relation.company, relation.buyer_company).then((res) => setLookups(res?.data)).catch(() => {})
  }, [relation.company, relation.buyer_company, canUpdate])

  const add = async () => {
    if (!row.seller_item || !row.buyer_item) return showToast('Choose the seller item and the buyer item.', 'warning')
    setSaving(true)
    try {
      await intercompanyApi.addItemMap(relation.id, { ...row, buyer_uom: row.buyer_uom || null })
      setRow({ seller_item: '', buyer_item: '', buyer_uom: '' })
      showToast('Item mapped', 'success')
      onChanged()
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    setSaving(true)
    try {
      await intercompanyApi.removeItemMap(relation.id, removing.id)
      confirm.hide()
      onChanged()
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setSaving(false)
    }
  }

  const items = (list) => (list || []).map((i) => ({ value: String(i.id), label: `${i.name} (${i.sku})` }))
  return (
    <>
      <p className="fs-12 text-muted">
        Items without a map are matched to the buyer item with the same SKU, bought in the same unit. Map an item here when
        the buyer uses a different code or unit; quantities are copied as they are.
      </p>
      {canUpdate && lookups && (
        <Row className="g-2 mb-3 align-items-end">
          <Col md={4}><Form.Label className="fs-12 fw-semibold mb-1">Seller Item ({relation.seller_name})</Form.Label>
            <UniversalSearchableDropdown options={items(lookups.seller?.items)} value={row.seller_item}
              onChange={(e) => setRow((r) => ({ ...r, seller_item: e.target.value }))} placeholder="Select item" showIcon={false} /></Col>
          <Col md={4}><Form.Label className="fs-12 fw-semibold mb-1">Buyer Item ({relation.buyer_name})</Form.Label>
            <UniversalSearchableDropdown options={items(lookups.buyer?.items)} value={row.buyer_item}
              onChange={(e) => setRow((r) => ({ ...r, buyer_item: e.target.value }))} placeholder="Select item" showIcon={false} /></Col>
          <Col md={2}><Form.Label className="fs-12 fw-semibold mb-1">Buyer Unit</Form.Label>
            <UniversalSearchableDropdown options={(lookups.buyer?.uoms || []).map((u) => ({ value: String(u.id), label: u.symbol }))}
              value={row.buyer_uom} onChange={(e) => setRow((r) => ({ ...r, buyer_uom: e.target.value }))} placeholder="Purchase unit" showIcon={false} /></Col>
          <Col md={2}><Button size="sm" className="w-100" onClick={add} disabled={saving}>Add Map</Button></Col>
        </Row>
      )}
      {relation.item_maps.length === 0
        ? <div className="text-muted text-center py-4 fs-13">No item maps — every item is matched by SKU.</div>
        : (
          <div className="table-responsive">
            <Table bordered hover className="align-middle fs-13 mb-0">
              <thead className="table-light"><tr><th>Seller Item</th><th>Buyer Item</th><th>Buyer Unit</th>{canUpdate && <th style={{ width: 90 }} />}</tr></thead>
              <tbody>
                {relation.item_maps.map((m) => (
                  <tr key={m.id}>
                    <td>{m.seller_item_name} <span className="text-muted font-monospace">{m.seller_item_sku}</span></td>
                    <td>{m.buyer_item_name} <span className="text-muted font-monospace">{m.buyer_item_sku}</span></td>
                    <td>{m.buyer_uom_symbol || 'Purchase unit'}</td>
                    {canUpdate && <td className="text-center">
                      <Button size="sm" variant="soft-danger" onClick={() => { setRemoving(m); confirm.show() }}>Remove</Button></td>}
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}
      <ActionConfirmModal show={confirm.open} onHide={confirm.hide} onConfirm={remove} actionName="Remove" variant="danger"
        icon="solar:trash-bin-trash-broken" message="Remove this item map?" itemName={removing?.seller_item_name} submitting={saving} />
    </>
  )
}

const DocumentsTab = ({ links }) => {
  const rows = flowRows(links)
  if (!rows.length) return <div className="text-muted text-center py-4 fs-13">No inter-company orders yet.</div>
  return (
    <div className="table-responsive">
      <Table bordered hover className="align-middle fs-13 mb-0">
        <thead className="table-light"><tr><th>Step</th><th>Seller Document</th><th>Buyer Document</th><th>Link</th><th>Note</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <td className="fw-semibold">{r.step}</td>
              <td><DocLink href={r.seller_href}>{r.seller_no}</DocLink> {r.seller_status && <StatusBadge value={r.seller_status} />}</td>
              <td><DocLink href={r.buyer_href}>{r.buyer_no}</DocLink> {r.buyer_status && <StatusBadge value={r.buyer_status} />}</td>
              <td><StatusBadge value={r.status} /></td>
              <td className={r.status === 'EXCEPTION' ? 'text-danger fs-12' : 'text-muted fs-12'}>{r.message}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  )
}

const RelationDetailPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const company = searchParams.get('company') || ''
  const { loading: permissionsLoading, can } = useModulePermissions('intercompany', ACTIONS)

  const [relation, setRelation] = useState(null)
  const [links, setLinks] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('documents')
  const editModal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [detail, flow] = await Promise.all([intercompanyApi.detail(id), intercompanyApi.links(id, { page_size: 100 })])
      setRelation(detail?.data || null)
      setLinks(flow?.results || [])
    } catch (err) {
      showToast(err.message || 'Failed to load the relation', 'danger')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => { load() }, [load])

  const counts = useMemo(() => {
    const rows = flowRows(links)
    return {
      orders: links.length,
      awaiting: rows.filter((r) => r.status === 'AWAITING_GRN').length,
      exceptions: rows.filter((r) => r.status === 'EXCEPTION').length,
      billed: rows.filter((r) => r.status === 'BILLED').length,
    }
  }, [links])

  if (permissionsLoading || loading) return <LoadingComponent subName="Sales Management" title="Inter-company" message="Loading..." />
  if (!relation) return <div className="p-4 text-muted">Relation not found.</div>

  // Both reports live in the Sales Reports hub, opened on the seller's books.
  const reportUrl = (slug) => `/sales-management/sales-reports?company=${relation.company}&report=${slug}`

  const tabs = [
    { eventKey: 'documents', label: 'Documents', icon: 'solar:documents-broken', badge: counts.orders },
    { eventKey: 'items', label: 'Item Map', icon: 'solar:link-broken', badge: relation.item_maps.length },
  ]

  return (
    <PageAccessGuard featureName="intercompany" requiredAction="view">
      <PageTitle title="Inter-company Relation" subName="Sales Management" />
      <DetailsPageHeader
        record={{
          id: relation.id,
          name: `${relation.seller_name} → ${relation.buyer_name}`,
          status: relation.is_active ? 'ACTIVE' : 'INACTIVE',
          status_display: relation.is_active ? 'Active' : 'Inactive',
        }}
        can={{ update: can.update, auditView: can.auditView }}
        modelName="Inter-company Relation"
        title={<div className="d-flex align-items-center gap-2 flex-wrap">
          <span>{relation.seller_name} → {relation.buyer_name}</span>
          {!relation.is_active && <Badge bg="soft-secondary" className="text-secondary">Inactive</Badge>}
        </div>}
        subTitle={`${relation.seller_customer_name} · ${relation.buyer_vendor_name}`}
        onBack={() => router.push(`/sales-management/intercompany?company=${company}`)}
        actions={['edit', 'history']}
        isEditing={false}
        setIsEditing={(open) => { if (open) editModal.show() }}
        canUpdate={can.update}
        canHistory={can.auditView}
        showDelete={false}
        historyFetchData={() => intercompanyApi.history(id)}
        historyModelName={`Inter-company: ${relation.seller_name} → ${relation.buyer_name}`}
        editLabel="Edit Relation"
        extraActions={
          <>
            <AppButton variant="soft-info" size="sm" icon="solar:scale-broken"
              onClick={() => router.push(reportUrl('intercompany-reconciliation'))}>
              <span>Reconciliation</span>
            </AppButton>
            <AppButton variant="soft-info" size="sm" icon="solar:layers-minimalistic-broken"
              onClick={() => router.push(reportUrl('intercompany-elimination'))}>
              <span>Elimination</span>
            </AppButton>
          </>
        }
      />

      <Row className="g-3 mb-3">
        <Col sm={6} xl={3}><KpiTile label="Orders" value={counts.orders} icon="solar:cart-large-2-broken" variant="primary" /></Col>
        <Col sm={6} xl={3}><KpiTile label="Bills Raised" value={counts.billed} icon="solar:bill-check-broken" variant="success" /></Col>
        <Col sm={6} xl={3}><KpiTile label="Awaiting Buyer Receipt" value={counts.awaiting} icon="solar:hourglass-broken" variant="warning"
          sub="Invoices whose buyer GRN is not approved yet" /></Col>
        <Col sm={6} xl={3}><KpiTile label="Needs Attention" value={counts.exceptions} icon="solar:danger-triangle-broken"
          variant={counts.exceptions ? 'danger' : 'secondary'} sub="A mirrored step the other company must fix" /></Col>
      </Row>

      <Row className="gy-3">
        <Col lg={6}>
          <DetailsCard title={`Seller · ${relation.seller_name}`} className="h-100">
            <DetailsField label="Customer for the Buyer" value={relation.seller_customer_name} xl={6} lg={6} />
            <DetailsField label="Due-from Account" value={accountText(relation.due_from)} xl={6} lg={6} />
            <DetailsField label="Inter-company Revenue" value={accountText(relation.ic_revenue) || 'Item revenue account'} xl={6} lg={6} />
            <DetailsField label="Price List" value={relation.price_list_name || 'Automatic'} xl={6} lg={6} />
          </DetailsCard>
        </Col>
        <Col lg={6}>
          <DetailsCard title={`Buyer · ${relation.buyer_name}`} className="h-100">
            <DetailsField label="Vendor for the Seller" value={relation.buyer_vendor_name} xl={6} lg={6} />
            <DetailsField label="Due-to Account" value={accountText(relation.due_to)} xl={6} lg={6} />
            <DetailsField label="Receiving Warehouse" value={relation.receiving_warehouse_name} xl={6} lg={6} />
            <DetailsField label="Document Owner" value={relation.buyer_agent_name} xl={6} lg={6} />
            {relation.notes && <DetailsField label="Notes" value={relation.notes} xl={12} lg={12} sm={12} />}
          </DetailsCard>
        </Col>
        <Col xs={12}>
          <Card className="border-0 shadow-sm">
            <CardTabs tabs={tabs} activeKey={tab} onSelect={setTab} />
            <CardBody className="p-3">
              {tab === 'documents' && <DocumentsTab links={links} />}
              {tab === 'items' && <ItemMapTab relation={relation} canUpdate={can.update} onChanged={load} />}
            </CardBody>
          </Card>
        </Col>
      </Row>

      <RelationModal show={editModal.open} onHide={editModal.hide} relation={relation}
        onSaved={() => { editModal.hide(); load() }} />
    </PageAccessGuard>
  )
}

export default RelationDetailPage
