'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Form, Row, Table } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import SmartTableSection from '@/components/table/SmartTableSection'
import StatusBadge from '@/components/ui/StatusBadge'
import AppModal from '@/components/ui/AppModal'
import AppButton from '@/components/ui/AppButton'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import useServerList from '@/hooks/useServerList'
import useUrlFilter from '@/hooks/useUrlFilter'
import { useModal } from '@/hooks/useModalView'
import { fetchCompanies } from '@/utils/erpHttp'
import { showToast } from '@/utils/toast'
import { customerApi } from '../customers/utils/customerApi'
import { describeTerm } from '../customers/utils/helper'

const EMPTY = { code: '', name: '', description: '', due_days: '0', discount_percent: '0', discount_days: '0', is_active: true }

const PaymentTermsPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const { loading: permissionsLoading, can } = useModulePermissions('payment-terms')
  const company = searchParams.get('company') || ''

  const [companies, setCompanies] = useState([])
  const [initLoading, setInitLoading] = useState(true)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [installments, setInstallments] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [selected, setSelected] = useState(null)
  const formModal = useModal()
  const deleteModal = useModal()
  const historyModal = useModal()

  useEffect(() => {
    fetchCompanies().then((list) => {
      setCompanies(list)
      if (!list.some((c) => String(c.id) === String(company)) && list[0]?.id) patchUrl({ company: String(list[0].id) })
    }).catch((err) => showToast(err.message, 'danger')).finally(() => setInitLoading(false))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const list = useServerList(customerApi.terms.fetch, {
    params: { company }, enabled: Boolean(company), onError: (err) => showToast(err.message, 'danger'),
  })

  const openForm = useCallback((record) => {
    setEditing(record)
    setForm(record ? {
 ...EMPTY,
...record,
due_days: String(record.due_days),
discount_percent: String(record.discount_percent),
      discount_days: String(record.discount_days) 
} : EMPTY)
    setInstallments((record?.installments || []).map((i) => ({ percent: String(i.percent), due_days: String(i.due_days) })))
    formModal.show()
  }, [formModal])

  const installmentTotal = installments.reduce((sum, i) => sum + Number(i.percent || 0), 0)

  const save = async () => {
    if (!form.code.trim() || !form.name.trim()) return showToast('Code and name are required.', 'warning')
    if (installments.length && Math.abs(installmentTotal - 100) > 0.0005) return showToast('Instalments must add up to 100%.', 'warning')
    setSubmitting(true)
    try {
      const payload = { ...form, company, installments }
      if (editing) await customerApi.terms.update(editing.id, payload)
      else await customerApi.terms.create(payload)
      showToast(editing ? 'Payment term updated' : 'Payment term created', 'success')
      formModal.hide()
      list.reload()
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const remove = async () => {
    setSubmitting(true)
    try {
      await customerApi.terms.remove(selected.id)
      showToast('Payment term deleted', 'success')
      deleteModal.hide()
      list.reload()
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const columns = useMemo(() => [
    { key: 'code', label: 'Code', width: 110, render: (v) => <span className="font-monospace">{v}</span> },
    { key: 'name', label: 'Payment Term', width: 220 },
    { key: 'description', label: 'Schedule', width: 260, render: (_, r) => describeTerm(r) },
    { key: 'is_active', label: 'Status', align: 'center', width: 100, render: (v) => <StatusBadge value={v} /> },
  ], [])
  const actions = useMemo(() => [
    { key: 'edit', visible: () => can.update, onClick: openForm },
    { key: 'delete', visible: () => can.delete, onClick: (r) => { setSelected(r); deleteModal.show() } },
  ], [can.update, can.delete, openForm, deleteModal])

  const companyOptions = useMemo(() => companies.map((c) => ({ value: String(c.id), label: c.company_name })), [companies])
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))
  const setRow = (i, key, value) => setInstallments((rows) => rows.map((r, idx) => (idx === i ? { ...r, [key]: value } : r)))

  if (permissionsLoading || initLoading) return <LoadingComponent subName="Sales Management" title="Payment Terms" />

  return (
    <PageAccessGuard featureName="payment-terms" requiredAction="view">
      <PageTitle title="Payment Terms" subName="Sales Management" />
      <Row>
        <Col xl={12}>
          <FilterContainer activeFilterCount={0} appliedFilters={[]}>
            <Row className="g-2">
              <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                <CompanyFilter options={companyOptions} value={company} onChange={(e) => patchUrl({ company: e.target.value })} />
              </Col>
            </Row>
            <FilterActionButtons className="mt-2" showCreate={can.create} onCreate={() => openForm(null)} createLabel="Add Payment Term"
              createDisabled={!company} showHistory={can.auditViewModel} onHistory={historyModal.show} />
          </FilterContainer>
          <SmartTableSection title="Payment Terms" titleIcon="solar:calendar-mark-broken" data={list.rows} columns={columns}
            actions={actions} company={company} pagination={list.pagination} {...list.tableProps}
            emptyText="No Payment Terms Found." selectCompanyText="Select A Company To Load Payment Terms." />
        </Col>
      </Row>

      <AppModal show={formModal.open} onHide={formModal.hide} title={editing ? 'Edit Payment Term' : 'Add Payment Term'}
        size="lg" onSubmit={save} submitLabel={editing ? 'Save Changes' : 'Create Term'} submitting={submitting}>
        <Row className="g-3">
          <Col md={4}><Form.Label className="fs-12 fw-semibold">Code <span className="text-danger">*</span></Form.Label>
            <Form.Control size="sm" value={form.code} onChange={(e) => set('code', e.target.value.toUpperCase())} /></Col>
          <Col md={8}><Form.Label className="fs-12 fw-semibold">Name <span className="text-danger">*</span></Form.Label>
            <Form.Control size="sm" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Net 30" /></Col>
          <Col md={4}><Form.Label className="fs-12 fw-semibold">Due After (days)</Form.Label>
            <Form.Control size="sm" type="number" min="0" value={form.due_days} disabled={installments.length > 0} onChange={(e) => set('due_days', e.target.value)} /></Col>
          <Col md={4}><Form.Label className="fs-12 fw-semibold">Early-payment Discount %</Form.Label>
            <Form.Control size="sm" type="number" min="0" max="100" value={form.discount_percent} onChange={(e) => set('discount_percent', e.target.value)} /></Col>
          <Col md={4}><Form.Label className="fs-12 fw-semibold">If Paid Within (days)</Form.Label>
            <Form.Control size="sm" type="number" min="0" value={form.discount_days} onChange={(e) => set('discount_days', e.target.value)} /></Col>
          <Col md={12}>
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="fs-12 fw-semibold">Instalments <span className="text-muted fw-normal">(optional — split the invoice into parts)</span></span>
              {installments.length > 0 && (
                <span className={`fs-12 font-monospace ${Math.abs(installmentTotal - 100) > 0.0005 ? 'text-danger' : 'text-success'}`}>Total {installmentTotal}%</span>
              )}
            </div>
            {installments.length > 0 && (
              <Table bordered size="sm" className="align-middle fs-13 mb-2">
                <thead className="table-light"><tr><th>#</th><th>Percent</th><th>Due after (days)</th><th style={{ width: 50 }} /></tr></thead>
                <tbody>
                  {installments.map((row, i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td><Form.Control size="sm" type="number" min="0" max="100" value={row.percent} onChange={(e) => setRow(i, 'percent', e.target.value)} /></td>
                      <td><Form.Control size="sm" type="number" min="0" value={row.due_days} onChange={(e) => setRow(i, 'due_days', e.target.value)} /></td>
                      <td className="text-center"><AppButton size="sm" variant="soft-danger" icon="solar:trash-bin-trash-broken"
                        onClick={() => setInstallments((rows) => rows.filter((_, idx) => idx !== i))} /></td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
            <AppButton size="sm" variant="soft-primary" icon="solar:add-circle-broken"
              onClick={() => setInstallments((rows) => [...rows, { percent: '', due_days: '0' }])}>Add Instalment</AppButton>
          </Col>
          <Col md={12}><Form.Check type="switch" id="term-active" label="Active" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} /></Col>
        </Row>
      </AppModal>
      <ActionConfirmModal show={deleteModal.open} onHide={deleteModal.hide} onConfirm={remove} actionName="Delete" variant="danger"
        icon="solar:trash-bin-trash-broken" message="Delete this payment term?" itemName={selected?.name} submitting={submitting} />
      <HistoryViewModal show={historyModal.open} onHide={historyModal.hide} fetchData={customerApi.terms.modelHistory} />
    </PageAccessGuard>
  )
}

export default PaymentTermsPage
