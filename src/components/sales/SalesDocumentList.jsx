'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import SmartTableSection from '@/components/table/SmartTableSection'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import useServerList from '@/hooks/useServerList'
import useUrlFilter from '@/hooks/useUrlFilter'
import { fetchCompanies } from '@/utils/erpHttp'
import { showToast } from '@/utils/toast'

/**
 * List page shell shared by the sales documents and the production setup lists: company + filter bar,
 * server-paginated table, create button and model history. Filters live in the URL.
 *
 * `filters`: [{ key, label, options }] · `renderCreate({ show, onHide, company, onSaved })` · `subName` (breadcrumb)
 * `pathFor(record)` (where a row opens; default `${basePath}/${id}`) · `toolbar` (rendered above the table)
 */
const SalesDocumentList = ({
  feature, title, tableTitle, icon, basePath, api, columns, filters = [], createLabel, renderCreate,
  searchPlaceholder, emptyText, subName = 'Sales Management', pathFor, toolbar,
}) => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const { loading: permissionsLoading, can } = useModulePermissions(feature, ['view', 'create', 'audit-view-model'])
  const [companies, setCompanies] = useState([])
  const [initLoading, setInitLoading] = useState(true)
  const createModal = useModal()
  const historyModal = useModal()

  const company = searchParams.get('company') || ''
  const filterKeys = filters.map((f) => f.key)
  const values = useMemo(
    () => Object.fromEntries(filterKeys.map((key) => [key, searchParams.get(key) || ''])),
    [searchParams, filterKeys.join()], // eslint-disable-line react-hooks/exhaustive-deps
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

  const list = useServerList(api.fetch, {
    params: { company, ...values },
    enabled: Boolean(company),
    onError: (err) => showToast(err.message || `Failed to load ${title.toLowerCase()}`, 'danger'),
  })

  const open = useCallback(
    (record) => router.push(`${pathFor ? pathFor(record) : `${basePath}/${record.id}`}?company=${company}`),
    [router, basePath, pathFor, company],
  )
  const actions = useMemo(() => [{ key: 'view', label: 'View', visible: () => can.view, onClick: open }], [can.view, open])
  const clear = Object.fromEntries(filterKeys.map((k) => [k, '']))
  const applied = filters.filter(({ key }) => values[key]).map(({ key, label, options }) => ({
    key, label, value: options.find((o) => String(o.value) === String(values[key]))?.label ?? values[key],
  }))

  if (permissionsLoading || initLoading) return <LoadingComponent subName={subName} title={title} message="Loading..." />

  return (
    <PageAccessGuard featureName={feature} requiredAction="view">
      <PageTitle title={title} subName={subName} />
      <Row>
        <Col xl={12}>
          <FilterContainer activeFilterCount={applied.length} appliedFilters={applied} onRemoveFilter={(key) => patchUrl({ [key]: '' })}>
            <Row className="g-2 align-items-stretch">
              <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                <CompanyFilter options={companies.map((c) => ({ value: String(c.id), label: c.company_name }))} value={company}
                  onChange={(e) => patchUrl({ company: e.target.value, ...clear })} />
              </Col>
              {filters.map(({ key, label, options }) => (
                <Col xs={12} sm={6} md={4} lg={2} className="d-flex" key={key}>
                  <UniversalSearchableDropdown className="h-100 w-100 d-flex flex-column" label={label} options={options}
                    value={values[key] || ''} onChange={(e) => patchUrl({ [key]: e.target.value })} placeholder={`All ${label}`}
                    showIcon={false} disabled={!company} />
                </Col>
              ))}
            </Row>
            <FilterActionButtons className="mt-2" showCreate={can.create && Boolean(renderCreate)} onCreate={createModal.show}
              createLabel={createLabel} createDisabled={!company} showReset onReset={() => patchUrl(clear)}
              resetDisabled={applied.length === 0} showHistory={can.auditViewModel} onHistory={historyModal.show} />
          </FilterContainer>
          {toolbar}
          <SmartTableSection title={tableTitle} titleIcon={icon} data={list.rows} columns={columns} actions={actions} company={company}
            pagination={list.pagination} {...list.tableProps} searchPlaceholder={searchPlaceholder} onRowClick={open}
            rowClassName="entity-list-row cursor-pointer" emptyText={emptyText} selectCompanyText="Select A Company To Load Records." />
        </Col>
      </Row>
      {renderCreate?.({
        show: createModal.open,
        onHide: createModal.hide,
        company,
        onSaved: (doc) => { createModal.hide(); if (doc?.id) open(doc); else list.reload() },
      })}
      <HistoryViewModal show={historyModal.open} onHide={historyModal.hide} fetchData={api.modelHistory} />
    </PageAccessGuard>
  )
}

export default SalesDocumentList
