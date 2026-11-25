'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import SmartTableSection from '@/components/table/SmartTableSection'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import BulkUploadModal from '@/components/bulk/BulkUploadModal'
import BulkJobHistoryModal from '@/components/bulk/BulkJobHistoryModal'
import { useModal } from '@/hooks/useModalView'
import useServerList from '@/hooks/useServerList'
import useUrlFilter from '@/hooks/useUrlFilter'
import { fetchCompanies } from '@/utils/erpHttp'
import { showToast } from '@/utils/toast'
import CustomerFilters from './components/CustomerFilters'
import CustomerModal from './modals/CustomerModal'
import { useCustomerTableConfig } from './hooks/useCustomerTableConfig'
import { customerApi, customerBulkApi } from './utils/customerApi'
import { usePageSetup } from './utils/usePageSetup'

const FILTER_KEYS = ['customer_type', 'customer_group', 'credit_hold', 'is_active']

const CustomersPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const { uiPermissions, permissionsLoading, can } = usePageSetup()

  const [companies, setCompanies] = useState([])
  const [groups, setGroups] = useState([])
  const [initLoading, setInitLoading] = useState(true)
  const [editing, setEditing] = useState(null)
  const [selected, setSelected] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const customerModal = useModal()
  const deleteConfirm = useModal()
  const historyModal = useModal()
  const bulkUploadModal = useModal()
  const bulkHistoryModal = useModal()

  const company = searchParams.get('company') || ''
  const filters = useMemo(
    () => Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) || ''])),
    [searchParams],
  )

  useEffect(() => {
    ;(async () => {
      try {
        const list = await fetchCompanies()
        setCompanies(list)
        if (!list.some((c) => String(c.id) === String(company)) && list[0]?.id) patchUrl({ company: String(list[0].id) })
      } catch (err) {
        showToast(err.message || 'Failed to load companies', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!company) return
    customerApi.groups.dropdown(company)
      .then((res) => setGroups(res?.data || []))
      .catch(() => setGroups([]))
  }, [company])

  const list = useServerList(customerApi.customers.fetch, {
    params: { company, ...filters },
    enabled: Boolean(company),
    onError: (err) => showToast(err.message || 'Failed to load customers', 'danger'),
  })

  const onView = useCallback((record) => router.push(`/sales-management/customers/${record.id}?company=${company}`), [router, company])
  const onEdit = useCallback((record) => { setEditing(record); customerModal.show() }, [customerModal])
  const onDelete = useCallback((record) => { setSelected(record); deleteConfirm.show() }, [deleteConfirm])

  const { columns, actions } = useCustomerTableConfig({ can: uiPermissions, onView, onEdit, onDelete })

  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await customerApi.customers.remove(selected.id)
      showToast('Customer deleted', 'success')
      deleteConfirm.hide()
      list.reload()
    } catch (err) {
      showToast(err.message || 'Delete failed', 'danger')
    } finally {
      setDeleting(false)
    }
  }

  const companyOptions = useMemo(() => companies.map((c) => ({ value: String(c.id), label: c.company_name })), [companies])
  const groupOptions = useMemo(() => groups.map((g) => ({ value: String(g.id), label: g.name })), [groups])

  if (permissionsLoading || initLoading) {
    return <LoadingComponent subName="Sales Management" title="Customers" message="Loading..." />
  }

  return (
    <PageAccessGuard featureName="customers" requiredAction="view">
      <PageTitle title="Customers" subName="Sales Management" />
      <Row>
        <Col xl={12}>
          <CustomerFilters
            companyOptions={companyOptions}
            company={company}
            onCompanyChange={(value) => patchUrl({ company: value, ...Object.fromEntries(FILTER_KEYS.map((k) => [k, ''])) })}
            groupOptions={groupOptions}
            filters={filters}
            onFilterChange={(key, value) => patchUrl({ [key]: value })}
            onClearFilters={() => patchUrl(Object.fromEntries(FILTER_KEYS.map((k) => [k, ''])))}
            canCreate={uiPermissions.canCreate}
            onCreateClick={() => { setEditing(null); customerModal.show() }}
            canHistory={uiPermissions.canAuditViewModel}
            onOpenHistory={historyModal.show}
            can={can}
            onBulkUpload={bulkUploadModal.show}
            onBulkHistory={bulkHistoryModal.show}
          />
          <SmartTableSection
            title="All Customers"
            titleIcon="solar:users-group-two-rounded-broken"
            data={list.rows}
            columns={columns}
            actions={actions}
            company={company}
            pagination={list.pagination}
            {...list.tableProps}
            searchPlaceholder="Search name, code, phone, BIN…"
            onRowClick={onView}
            rowClassName="entity-list-row cursor-pointer"
            emptyText="No Customers Found."
            selectCompanyText="Select A Company To Load Customers."
          />
        </Col>
      </Row>

      <CustomerModal
        show={customerModal.open}
        onHide={customerModal.hide}
        companyId={company}
        customer={editing}
        onSaved={() => { customerModal.hide(); list.reload() }}
      />
      <ActionConfirmModal
        show={deleteConfirm.open}
        onHide={deleteConfirm.hide}
        onConfirm={confirmDelete}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="Delete this customer? A customer already used on documents cannot be deleted — deactivate it instead."
        itemName={selected?.customer_name}
        submitting={deleting}
      />
      <BulkUploadModal
        show={bulkUploadModal.open}
        onHide={bulkUploadModal.hide}
        api={customerBulkApi}
        company={company}
        title="Bulk Upload Customers"
        onCompleted={() => list.reload()}
      />
      <BulkJobHistoryModal
        show={bulkHistoryModal.open}
        onHide={bulkHistoryModal.hide}
        api={customerBulkApi}
        company={company}
        title="Customer Bulk Upload History"
      />
      <HistoryViewModal show={historyModal.open} onHide={historyModal.hide} fetchData={customerApi.customers.modelHistory} />
    </PageAccessGuard>
  )
}

export default CustomersPage
