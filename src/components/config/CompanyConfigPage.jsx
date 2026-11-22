'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, CardHeader, Col, Form, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import FilterContainer from '@/components/ui/FilterContainer'
import CompanyFilter from '@/components/ui/CompanyFilter'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import useUrlFilter from '@/hooks/useUrlFilter'
import { fetchCompanies } from '@/utils/erpHttp'
import { showToast } from '@/utils/toast'

/**
 * One-row-per-company configuration page (sales, production, inter-company accounting).
 *
 * The page is described, not hand-written: `sections` lists the fields and their kind, and
 * the same component renders the read view, the edit form and the save — the layout and
 * buttons are the procurement accounting config page's.
 *
 *   sections = [{ title, icon, fields: [{ key, label, kind, required, help, options }] }]
 *   kind: 'account' | 'accounts' (several) | 'journal' | 'costCenter' | 'warehouse' | 'select' | 'number' | 'text'
 *   api:  { fetch(company), save(payload), lookups(company), modelHistory(params) }
 */
const LOOKUP_OPTIONS = {
  // `account_rules[field]` (from the backend serializer) narrows each account dropdown to the right side of the chart.
  account: (l, field) => (l.accounts || [])
    .filter((a) => !l.account_rules?.[field.key] || l.account_rules[field.key].includes(a.account_type))
    .map((a) => ({ value: a.id, label: `${a.code} - ${a.name}` })),
  accounts: (l, field) => LOOKUP_OPTIONS.account(l, field),
  journal: (l) => (l.journals || []).map((j) => ({ value: j.id, label: `${j.name} (${j.category})` })),
  costCenter: (l) => (l.cost_centers || []).map((c) => ({ value: c.id, label: c.cost_center_name })),
  warehouse: (l) => (l.warehouses || []).map((w) => ({ value: w.id, label: `${w.code} - ${w.name}` })),
}

const fieldsOf = (sections) => sections.flatMap((section) => section.fields)

const blank = (f) => (f.kind === 'accounts' ? [] : f.kind === 'number' ? (f.defaultValue ?? '0') : (f.defaultValue ?? ''))

const emptyForm = (sections) => Object.fromEntries(fieldsOf(sections).map((f) => [f.key, blank(f)]))

const formFrom = (sections, config) =>
  Object.fromEntries(fieldsOf(sections).map((f) => [f.key, config?.[f.key] ?? blank(f)]))

const isEmpty = (value) => (Array.isArray(value) ? value.length === 0 : !value)

const ReadValue = ({ field, config, options }) => {
  const raw = config?.[field.key]
  let text = field.kind === 'accounts' ? (config?.[`${field.key}_names`] || []).join(', ') : config?.[`${field.key}_name`]
  if (!text && field.kind === 'select') text = options.find((o) => String(o.value) === String(raw))?.label
  if (!text && (field.kind === 'number' || field.kind === 'text')) text = raw
  return <div className="fw-semibold text-dark fs-13 py-1">{text || '—'}</div>
}

const CompanyConfigPage = ({ featureName, title, subName, setupTitle, api, sections }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const { loading: permissionsLoading, can } = useModulePermissions(featureName, ['view', 'update', 'audit-view-model'])

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [initLoading, setInitLoading] = useState(true)
  const [loading, setLoading] = useState(false)
  const [lookups, setLookups] = useState({})
  const [config, setConfig] = useState(null)
  const [form, setForm] = useState(() => emptyForm(sections))
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const historyModal = useModal()

  useEffect(() => {
    ;(async () => {
      try {
        const list = await fetchCompanies()
        setCompanies(list)
        const wanted = searchParams.get('company') || searchParams.get('company_id')
        const target = list.some((c) => String(c.id) === String(wanted)) ? wanted : list[0]?.id
        if (target) {
          setCompany(String(target))
          if (!wanted) patchUrl({ company: String(target) })
        }
      } catch (err) {
        showToast(err.message || 'Failed to load companies.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async (companyId) => {
    if (!companyId) return
    setLoading(true)
    try {
      const [configRes, lookupRes] = await Promise.all([api.fetch(companyId), api.lookups(companyId)])
      const data = configRes?.data || null
      setLookups(lookupRes?.data || {})
      setConfig(data)
      setForm(data ? formFrom(sections, data) : emptyForm(sections))
      setIsEditing(!data && can.update)
    } catch (err) {
      showToast(err.message || 'Failed to load the configuration.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [api, sections, can.update])

  useEffect(() => {
    if (company && !initLoading && !permissionsLoading) load(company)
  }, [company, initLoading, permissionsLoading, load])

  const optionsFor = useCallback(
    (field) => (field.kind === 'select' ? field.options || [] : (LOOKUP_OPTIONS[field.kind] || (() => []))(lookups, field)),
    [lookups],
  )

  const handleSubmit = async (event) => {
    event.preventDefault()
    const missing = fieldsOf(sections).find((f) => f.required && isEmpty(form[f.key]))
    if (missing) {
      showToast(`${missing.label} is required.`, 'warning')
      return
    }
    setSubmitting(true)
    try {
      const payload = { company }
      fieldsOf(sections).forEach((f) => {
        payload[f.key] = form[f.key] === '' && f.kind !== 'text' ? null : form[f.key]   // text fields keep '' (not nullable)
      })
      await api.save(payload)
      showToast(`${title} saved.`, 'success')
      await load(company)
    } catch (err) {
      showToast(err.message || 'Failed to save the configuration.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const companyOptions = useMemo(() => companies.map((c) => ({ value: String(c.id), label: c.company_name })), [companies])

  if (permissionsLoading || initLoading) {
    return <LoadingComponent subName={subName} title={title} message={permissionsLoading ? 'Checking Permissions...' : 'Loading Companies...'} />
  }

  return (
    <PageAccessGuard featureName={featureName} requiredAction="view">
      <PageTitle title={title} subName={subName} />
      <Row>
        <Col xl={12}>
          <FilterContainer activeFilterCount={0} appliedFilters={[]}>
            <Row className="g-2">
              <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                <CompanyFilter
                  options={companyOptions}
                  value={company}
                  disabled={isEditing && !!config}
                  onChange={(e) => { setCompany(e.target.value); patchUrl({ company: e.target.value }) }}
                />
              </Col>
            </Row>
          </FilterContainer>

          {loading ? (
            <LoadingComponent subName={subName} title={title} message="Loading configuration..." />
          ) : !company ? (
            <Card className="mt-4"><CardBody className="text-center text-muted py-5">Select a company to view its configuration.</CardBody></Card>
          ) : (
            <Form onSubmit={handleSubmit} className="mt-4">
              <Card className="border shadow-sm">
                <CardHeader className="d-flex justify-content-between align-items-center py-2 bg-light-subtle border-bottom">
                  <h6 className="mb-0 fw-semibold">
                    <IconifyIcon icon="solar:settings-broken" className="me-2 text-primary" />
                    {setupTitle || `${title} Setup`}
                  </h6>
                  <div className="d-flex gap-2">
                    {isEditing ? (
                      <>
                        {config && (
                          <AppButton variant="outline-secondary" size="sm" disabled={submitting}
                            icon="solar:close-circle-broken"
                            onClick={() => { setForm(formFrom(sections, config)); setIsEditing(false) }}>
                            Cancel
                          </AppButton>
                        )}
                        {/* Distinct keys: reusing the Edit button's DOM node would turn it into this submit
                            button mid-click, and the browser would then submit the form. */}
                        <AppButton key="save" type="submit" variant="primary" size="sm" loading={submitting} icon="solar:diskette-broken">
                          Save Configuration
                        </AppButton>
                      </>
                    ) : (
                      <>
                        <ModelHistoryButton show={can.auditViewModel} onClick={historyModal.show} />
                        {can.update && (
                          <AppButton key="edit" variant="primary" size="sm" icon="solar:pen-2-broken" onClick={() => setIsEditing(true)}>
                            Edit Configuration
                          </AppButton>
                        )}
                      </>
                    )}
                  </div>
                </CardHeader>
                <CardBody className="p-4">
                  <Row className="g-4">
                    {sections.map((section) => (
                      <SectionBlock key={section.title} section={section}>
                        {section.fields.map((field) => (
                          <Col md={field.width || 4} key={field.key}>
                            <Form.Group>
                              <Form.Label className="text-muted fs-12 mb-1">
                                {field.label} {field.required && <span className="text-danger">*</span>}
                              </Form.Label>
                              {!isEditing ? (
                                <ReadValue field={field} config={config} options={optionsFor(field)} />
                              ) : field.kind === 'number' ? (
                                <Form.Control type="number" step="0.001" min="0" size="sm" value={form[field.key] ?? ''}
                                  onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.value }))} />
                              ) : field.kind === 'accounts' ? (
                                <SearchableCheckboxList
                                  items={optionsFor(field).map((o) => ({ id: String(o.value), name: o.label }))}
                                  selectedIds={(form[field.key] || []).map(String)}
                                  onToggle={(id) => setForm((f) => {
                                    const current = (f[field.key] || []).map(String)
                                    return { ...f, [field.key]: current.includes(id) ? current.filter((v) => v !== id) : [...current, id] }
                                  })}
                                  placeholder={`Select ${field.label}`}
                                  showIdBadge={false}
                                />
                              ) : field.kind === 'text' ? (
                                <Form.Control type="text" size="sm" value={form[field.key] ?? ''}
                                  onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.value }))} />
                              ) : (
                                <UniversalSearchableDropdown
                                  options={optionsFor(field)}
                                  value={form[field.key] ?? ''}
                                  onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.value }))}
                                  placeholder={`Select ${field.label}`}
                                  showIcon={false}
                                />
                              )}
                              {field.help && <Form.Text className="text-muted fs-11">{field.help}</Form.Text>}
                            </Form.Group>
                          </Col>
                        ))}
                      </SectionBlock>
                    ))}
                  </Row>
                </CardBody>
              </Card>
            </Form>
          )}
        </Col>
      </Row>
      <HistoryViewModal show={historyModal.open} onHide={historyModal.hide} fetchData={api.modelHistory} />
    </PageAccessGuard>
  )
}

const SectionBlock = ({ section, children }) => (
  <>
    <Col md={12} className="mt-3">
      <div className="d-flex align-items-center gap-2 border-bottom pb-2 mb-1">
        <IconifyIcon icon={section.icon || 'solar:wallet-money-broken'} className="text-primary fs-20" />
        <h6 className="text-primary mb-0 fw-bold">{section.title}</h6>
      </div>
      {section.description && <div className="text-muted fs-12 mt-1">{section.description}</div>}
    </Col>
    {children}
  </>
)

export default CompanyConfigPage
