'use client'

import { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { Badge, Card, CardBody, Col, Row, Table } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import StatusBadge from '@/components/ui/StatusBadge'
import AppButton from '@/components/ui/AppButton'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import PriceListModal from '@/components/sales/PriceListModal'
import { priceListApi } from '@/components/sales/salesApi'
import { PRICE_LIST_KINDS, PRICE_LIST_STATUSES, labelOf, money } from '@/components/sales/salesHelpers'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'

const ACTIONS = ['view', 'create', 'update', 'delete', 'submit', 'audit-view']

/** Lifecycle buttons and the confirmation each one asks for. */
const STEPS = {
  submit: { label: 'Submit for Approval', variant: 'success', icon: 'solar:check-circle-broken', message: 'Send this price list to its approvers? It cannot be edited while they review it.' },
  version: { label: 'New Version', variant: 'primary', icon: 'solar:copy-broken', message: 'Create the next version as a draft? The current version keeps pricing until the new one is approved.' },
  archive: { label: 'Archive', variant: 'danger', icon: 'solar:archive-broken', message: 'Archive this price list? It stops pricing new documents immediately.' },
  delete: { label: 'Delete', variant: 'danger', icon: 'solar:trash-bin-trash-broken', message: 'Delete this draft price list?' },
}

const PriceListDetailPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const company = useSearchParams().get('company') || ''
  const { loading: permissionsLoading, can } = useModulePermissions('price-lists', ACTIONS)
  const [doc, setDoc] = useState(null)
  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState(null)
  const [busy, setBusy] = useState(false)
  const editModal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setDoc((await priceListApi.detail(id))?.data || null)
    } catch (err) {
      showToast(err.message || 'Failed to load price list', 'danger')
    } finally {
      setLoading(false)
    }
  }, [id])
  useEffect(() => { load() }, [load])

  const run = async () => {
    setBusy(true)
    try {
      if (step === 'delete') {
        await priceListApi.remove(id)
        showToast('Price list deleted', 'success')
        router.push(`/sales-management/price-lists?company=${company}`)
        return
      }
      const res = step === 'submit' ? await priceListApi.submit(id)
        : await priceListApi.action(id, step === 'version' ? 'new-version' : 'archive')
      showToast(res?.message || 'Done', 'success')
      setStep(null)
      if (step === 'version' && res?.data?.id) router.push(`/sales-management/price-lists/${res.data.id}?company=${company}`)
      else load()
    } catch (err) {
      showToast(err.message || 'Action failed', 'danger')
    } finally {
      setBusy(false)
    }
  }

  if (permissionsLoading || loading) return <LoadingComponent subName="Sales Management" title="Price List" message="Loading..." />
  if (!doc) return <div className="p-4 text-muted">Price list not found.</div>

  const latest = doc.versions?.[0]?.id === doc.id
  const buttons = [
    doc.status === 'DRAFT' && can.delete && 'delete',
    doc.status === 'APPROVED' && can.update && 'archive',
    doc.status === 'APPROVED' && latest && can.create && 'version',
    doc.is_editable && can.submit && 'submit',
  ].filter(Boolean)

  return (
    <PageAccessGuard featureName="price-lists" requiredAction="view">
      <PageTitle title="Price List Details" subName="Sales Management" />
      <DetailsPageHeader
        record={{ id: doc.id, status: doc.status, status_display: labelOf(PRICE_LIST_STATUSES, doc.status) }}
        can={{ update: can.update, auditView: can.auditView }}
        modelName="Price List"
        title={<div className="d-flex align-items-center gap-2"><span className="font-monospace">{doc.code}</span><Badge bg="soft-info" className="text-info">v{doc.version}</Badge><span>{doc.name}</span></div>}
        subTitle={labelOf(PRICE_LIST_KINDS, doc.kind)}
        onBack={() => router.push(`/sales-management/price-lists?company=${company}`)}
        actions={['history']}
        canHistory={can.auditView}
        showDelete={false}
        historyFetchData={() => priceListApi.history(id)}
        historyModelName={`Price List: ${doc.code} v${doc.version}`}
        signatory_details={doc.signatory_details ?? {}}
        signatory_history={doc.signatory_history ?? {}}
        signatoryModelName="pricelist"
        signatoryObjectId={doc.id}
        signatoryStatus={doc.status}
        onSignatorySuccess={load}
        extraActions={
          <>
            {doc.is_editable && can.update && (
              <AppButton variant="soft-warning" size="sm" icon="solar:pen-2-broken" onClick={editModal.show}><span>Edit</span></AppButton>
            )}
            {buttons.map((key) => (
              <AppButton key={key} variant={`soft-${STEPS[key].variant}`} size="sm" icon={STEPS[key].icon} onClick={() => setStep(key)}>
                <span>{STEPS[key].label}</span>
              </AppButton>
            ))}
          </>
        }
      />
      <Row className="gy-3">
        <Col lg={7}>
          <DetailsCard title="Price List" className="h-100">
            <DetailsField label="Applies To" value={doc.customer_name || doc.customer_group_name || 'Every customer'} xl={6} lg={6} />
            <DetailsField label="Currency" value={doc.currency_code || 'Base currency'} xl={6} lg={6} />
            <DetailsField label="Valid From" value={doc.valid_from} xl={6} lg={6} />
            <DetailsField label="Valid To" value={doc.valid_to || 'Open-ended'} xl={6} lg={6} />
            <DetailsField label="Priority" value={doc.priority} xl={6} lg={6} />
            <DetailsField label="Approved By" value={doc.approved_by_name} xl={6} lg={6} />
            {doc.rejection_reason && <DetailsField label="Rejection Reason" value={doc.rejection_reason} xl={12} lg={12} />}
            {doc.notes && <DetailsField label="Notes" value={doc.notes} xl={12} lg={12} />}
          </DetailsCard>
        </Col>
        <Col lg={5}>
          <DetailsCard title="Versions" className="h-100">
            <Table size="sm" className="fs-13 mb-0">
              <tbody>
                {(doc.versions || []).map((v) => (
                  <tr key={v.id} className={v.id === doc.id ? 'table-active' : 'cursor-pointer'}
                    onClick={() => v.id !== doc.id && router.push(`/sales-management/price-lists/${v.id}?company=${company}`)}>
                    <td>v{v.version}</td><td>{v.valid_from} → {v.valid_to || 'open'}</td>
                    <td className="text-end"><StatusBadge value={v.status} status_display={labelOf(PRICE_LIST_STATUSES, v.status)} /></td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </DetailsCard>
        </Col>
        <Col xs={12}>
          <Card className="border-0 shadow-sm">
            <CardBody className="p-3">
              <h6 className="fw-bold mb-2">Prices ({doc.lines.length})</h6>
              <div className="table-responsive">
                <Table bordered hover size="sm" className="align-middle fs-13 mb-0">
                  <thead className="table-light"><tr><th>Item</th><th>Unit</th><th className="text-end">From Qty</th><th className="text-end">Unit Price</th><th className="text-end">Std. Disc %</th></tr></thead>
                  <tbody>
                    {doc.lines.map((l) => (
                      <tr key={l.id}>
                        <td><span className="fw-semibold">{l.item_name}</span> <span className="text-muted fs-11">{l.item_sku}</span></td>
                        <td>{l.uom_symbol}</td>
                        <td className="text-end font-monospace">{Number(l.min_quantity)}</td>
                        <td className="text-end font-monospace">{money(l.unit_price)}</td>
                        <td className="text-end font-monospace">{Number(l.discount_percent)}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>

      <PriceListModal show={editModal.open} onHide={editModal.hide} companyId={company || doc.company} priceListId={doc.id}
        onSaved={() => { editModal.hide(); load() }} />
      <ActionConfirmModal show={Boolean(step)} onHide={() => setStep(null)} onConfirm={run} actionName={step ? STEPS[step].label : ''}
        variant={step ? STEPS[step].variant : 'primary'} icon={step ? STEPS[step].icon : undefined} message={step ? STEPS[step].message : ''}
        itemName={`${doc.code} v${doc.version}`} submitting={busy} />
    </PageAccessGuard>
  )
}

export default PriceListDetailPage
