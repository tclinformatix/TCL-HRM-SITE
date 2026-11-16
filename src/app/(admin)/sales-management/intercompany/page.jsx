'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import SmartTableSection from '@/components/table/SmartTableSection'
import StatusBadge from '@/components/ui/StatusBadge'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import useServerList from '@/hooks/useServerList'
import useUrlFilter from '@/hooks/useUrlFilter'
import { useModal } from '@/hooks/useModalView'
import { fetchCompanies } from '@/utils/erpHttp'
import { showToast } from '@/utils/toast'
import RelationModal from './modals/RelationModal'
import { intercompanyApi } from './utils/intercompanyApi'

const IntercompanyPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const { loading: permissionsLoading, can } = useModulePermissions('intercompany')
  const company = searchParams.get('company') || ''

  const [companies, setCompanies] = useState([])
  const [initLoading, setInitLoading] = useState(true)
  const [editing, setEditing] = useState(null)
  const formModal = useModal()
  const historyModal = useModal()

  useEffect(() => {
    fetchCompanies().then((list) => {
      setCompanies(list)
      if (!list.some((c) => String(c.id) === String(company)) && list[0]?.id) patchUrl({ company: String(list[0].id) })
    }).catch((err) => showToast(err.message, 'danger')).finally(() => setInitLoading(false))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const list = useServerList(intercompanyApi.fetch, {
    params: { company }, enabled: Boolean(company), onError: (err) => showToast(err.message, 'danger'),
  })

  const openDetail = useCallback((row) => router.push(`/sales-management/intercompany/${row.id}?company=${company}`), [router, company])
  const openForm = useCallback(async (row) => {
    if (!row) {
      setEditing(null)
      formModal.show()
      return
    }
    try {
      const res = await intercompanyApi.detail(row.id)
      setEditing(res?.data || null)
      formModal.show()
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }, [formModal])

  const columns = useMemo(() => [
    { key: 'seller_name', label: 'Seller', width: 220 },
    { key: 'buyer_name', label: 'Buyer', width: 220 },
    { key: 'seller_customer_name', label: 'Seller Customer', width: 200 },
    { key: 'buyer_vendor_name', label: 'Buyer Vendor', width: 200 },
    { key: 'order_count', label: 'Orders', align: 'center', width: 90 },
    { key: 'is_active', label: 'Status', align: 'center', width: 100, render: (v) => <StatusBadge value={v} /> },
  ], [])
  const actions = useMemo(() => [
    { key: 'view', visible: () => can.view, onClick: openDetail },
    { key: 'edit', visible: () => can.update, onClick: openForm },
  ], [can.view, can.update, openDetail, openForm])

  const companyOptions = useMemo(() => companies.map((c) => ({ value: String(c.id), label: c.company_name })), [companies])

  if (permissionsLoading || initLoading) return <LoadingComponent subName="Sales Management" title="Inter-company" />

  return (
    <PageAccessGuard featureName="intercompany" requiredAction="view">
      <PageTitle title="Inter-company" subName="Sales Management" />
      <Row>
        <Col xl={12}>
          <FilterContainer activeFilterCount={0} appliedFilters={[]}>
            <Row className="g-2">
              <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                <CompanyFilter options={companyOptions} value={company} onChange={(e) => patchUrl({ company: e.target.value })} />
              </Col>
            </Row>
            <FilterActionButtons className="mt-2" showCreate={can.create} onCreate={() => openForm(null)} createLabel="Add Relation"
              createDisabled={!company} showHistory={can.auditViewModel} onHistory={historyModal.show} />
          </FilterContainer>
          <SmartTableSection title="Inter-company Relations" titleIcon="solar:buildings-2-broken" data={list.rows} columns={columns}
            actions={actions} onRowClick={openDetail} company={company} pagination={list.pagination} {...list.tableProps}
            emptyText="No Inter-company Relations Found." selectCompanyText="Select A Company To Load Relations." />
        </Col>
      </Row>

      <RelationModal show={formModal.open} onHide={formModal.hide} relation={editing} defaultCompany={company}
        onSaved={() => { formModal.hide(); list.reload() }} />
      <HistoryViewModal show={historyModal.open} onHide={historyModal.hide} fetchData={intercompanyApi.modelHistory} />
    </PageAccessGuard>
  )
}

export default IntercompanyPage
