'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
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
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useModulePermissions from '@/hooks/useModulePermissions'
import useServerList from '@/hooks/useServerList'
import useUrlFilter from '@/hooks/useUrlFilter'
import { useModal } from '@/hooks/useModalView'
import { fetchCompanies } from '@/utils/erpHttp'
import { showToast } from '@/utils/toast'
import { customerApi } from '../customers/utils/customerApi'
import { money } from '../customers/utils/helper'

const EMPTY = { code: '', name: '', description: '', default_payment_term: '', ar_account: '', default_credit_limit: '0', is_active: true }

const CustomerGroupsPage = () => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const { loading: permissionsLoading, can } = useModulePermissions('customer-groups')
  const company = searchParams.get('company') || ''

  const [companies, setCompanies] = useState([])
  const [initLoading, setInitLoading] = useState(true)
  const [terms, setTerms] = useState([])
  const [accounts, setAccounts] = useState([])
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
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

  useEffect(() => {
    if (!company) return
    customerApi.customers.lookups(company).then((res) => {
      setTerms(res?.data?.payment_terms || [])
      setAccounts(res?.data?.accounts || [])
    }).catch(() => {})
  }, [company])

  const list = useServerList(customerApi.groups.fetch, {
    params: { company }, enabled: Boolean(company), onError: (err) => showToast(err.message, 'danger'),
  })

  const openForm = useCallback((record) => {
    setEditing(record)
    setForm(record ? {
      ...EMPTY,
...record,
default_payment_term: record.default_payment_term || '',
ar_account: record.ar_account || '',
      default_credit_limit: String(record.default_credit_limit ?? '0'),
    } : EMPTY)
    formModal.show()
  }, [formModal])

  const save = async () => {
    if (!form.code.trim() || !form.name.trim()) return showToast('Code and name are required.', 'warning')
    setSubmitting(true)
    try {
      const payload = { ...form, company, default_payment_term: form.default_payment_term || null, ar_account: form.ar_account || null }
      if (editing) await customerApi.groups.update(editing.id, payload)
      else await customerApi.groups.create(payload)
      showToast(editing ? 'Group updated' : 'Group created', 'success')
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
      await customerApi.groups.remove(selected.id)
      showToast('Group deleted', 'success')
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
    { key: 'name', label: 'Group', width: 220 },
    { key: 'default_payment_term_name', label: 'Default Term', width: 150 },
    { key: 'ar_account_name', label: 'Receivable Account', width: 220 },
    { key: 'default_credit_limit', label: 'Default Credit Limit', align: 'end', width: 150, render: (v) => <span className="font-monospace">{money(v)}</span> },
    { key: 'customer_count', label: 'Customers', align: 'center', width: 100 },
    { key: 'is_active', label: 'Status', align: 'center', width: 100, render: (v) => <StatusBadge value={v} /> },
  ], [])
  const actions = useMemo(() => [
    { key: 'edit', visible: () => can.update, onClick: openForm },
    { key: 'delete', visible: () => can.delete, onClick: (r) => { setSelected(r); deleteModal.show() } },
  ], [can.update, can.delete, openForm, deleteModal])

  const companyOptions = useMemo(() => companies.map((c) => ({ value: String(c.id), label: c.company_name })), [companies])
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  if (permissionsLoading || initLoading) return <LoadingComponent subName="Sales Management" title="Customer Groups" />

  return (
    <PageAccessGuard featureName="customer-groups" requiredAction="view">
      <PageTitle title="Customer Groups" subName="Sales Management" />
      <Row>
        <Col xl={12}>
          <FilterContainer activeFilterCount={0} appliedFilters={[]}>
            <Row className="g-2">
              <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                <CompanyFilter options={companyOptions} value={company} onChange={(e) => patchUrl({ company: e.target.value })} />
              </Col>
            </Row>
            <FilterActionButtons className="mt-2" showCreate={can.create} onCreate={() => openForm(null)} createLabel="Add Group"
              createDisabled={!company} showHistory={can.auditViewModel} onHistory={historyModal.show} />
          </FilterContainer>
          <SmartTableSection title="Customer Groups" titleIcon="solar:users-group-rounded-broken" data={list.rows} columns={columns}
            actions={actions} company={company} pagination={list.pagination} {...list.tableProps}
            emptyText="No Customer Groups Found." selectCompanyText="Select A Company To Load Groups." />
        </Col>
      </Row>

      <AppModal show={formModal.open} onHide={formModal.hide} title={editing ? 'Edit Customer Group' : 'Add Customer Group'}
        size="lg" onSubmit={save} submitLabel={editing ? 'Save Changes' : 'Create Group'} submitting={submitting}>
        <Row className="g-3">
          <Col md={4}><Form.Label className="fs-12 fw-semibold">Code <span className="text-danger">*</span></Form.Label>
            <Form.Control size="sm" value={form.code} onChange={(e) => set('code', e.target.value.toUpperCase())} /></Col>
          <Col md={8}><Form.Label className="fs-12 fw-semibold">Name <span className="text-danger">*</span></Form.Label>
            <Form.Control size="sm" value={form.name} onChange={(e) => set('name', e.target.value)} /></Col>
          <Col md={6}><Form.Label className="fs-12 fw-semibold">Default Payment Term</Form.Label>
            <UniversalSearchableDropdown options={terms.map((t) => ({ value: String(t.id), label: t.name }))} value={form.default_payment_term ? String(form.default_payment_term) : ''}
              onChange={(e) => set('default_payment_term', e.target.value)} placeholder="None" showIcon={false} /></Col>
          <Col md={6}><Form.Label className="fs-12 fw-semibold">Receivable Account</Form.Label>
            <UniversalSearchableDropdown options={accounts.map((a) => ({ value: String(a.id), label: `${a.code} - ${a.name}` }))} value={form.ar_account ? String(form.ar_account) : ''}
              onChange={(e) => set('ar_account', e.target.value)} placeholder="Sales configuration" showIcon={false} /></Col>
          <Col md={6}><Form.Label className="fs-12 fw-semibold">Default Credit Limit</Form.Label>
            <Form.Control size="sm" type="number" min="0" value={form.default_credit_limit} onChange={(e) => set('default_credit_limit', e.target.value)} /></Col>
          <Col md={6} className="d-flex align-items-end">
            <Form.Check type="switch" id="group-active" label="Active" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} /></Col>
          <Col md={12}><Form.Label className="fs-12 fw-semibold">Description</Form.Label>
            <Form.Control as="textarea" rows={2} size="sm" value={form.description} onChange={(e) => set('description', e.target.value)} /></Col>
        </Row>
      </AppModal>
      <ActionConfirmModal show={deleteModal.open} onHide={deleteModal.hide} onConfirm={remove} actionName="Delete" variant="danger"
        icon="solar:trash-bin-trash-broken" message="Delete this customer group?" itemName={selected?.name} submitting={submitting} />
      <HistoryViewModal show={historyModal.open} onHide={historyModal.hide} fetchData={customerApi.groups.modelHistory} />
    </PageAccessGuard>
  )
}

export default CustomerGroupsPage
