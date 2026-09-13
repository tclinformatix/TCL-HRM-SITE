'use client'

import { useCallback, useEffect, useState } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import BackButton from '@/components/ui/BackButton'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterContainer from '@/components/ui/FilterContainer'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TemplateCardGrid from '@/components/document-templates/TemplateCardGrid'
import BankAdviceTemplateEditor from '@/components/bank-advice/BankAdviceTemplateEditor'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import useModulePermissions from '@/hooks/useModulePermissions'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { bankAdviceTemplateApi } from '@/utils/bankAdviceApi'

/**
 * Bank advice layouts for one company.
 *
 * Gated on `payroll-settings`, not on `bank-advice`: a layout is a configuration
 * decision, and someone who raises letters every month should not also be able
 * to rewrite the wording the bank has been receiving for years.
 */
const FEATURE = 'payroll-settings'

const BankAdviceTemplatesPage = () => {
  const router = useRouter()
  const { can, loading: permissionsLoading } = useModulePermissions(FEATURE)

  const [templates, setTemplates] = useState([])
  const [catalogue, setCatalogue] = useState(null)
  const [loadingTemplates, setLoadingTemplates] = useState(false)
  const [editing, setEditing] = useState(undefined) // undefined = list, null = new, object = edit
  const [apiError, setApiError] = useState(null)

  const loadTemplates = useCallback(async (companyId) => {
    if (!companyId) return
    setLoadingTemplates(true)
    try {
      const list = await bankAdviceTemplateApi.list(companyId)
      setTemplates(Array.isArray(list) ? list : [])
    } catch (err) {
      if (err.status === 404 || err.status === 500) setApiError(err)
      else showToast(err.message || 'Failed to load templates.', 'danger')
    } finally {
      setLoadingTemplates(false)
    }
  }, [])

  const {
    companies,
    companyId,
    loading: initLoading,
    handleCompanyChange,
  } = useCompanyFilter(bankAdviceTemplateApi.getCompanies, {
    onCompanySelected: (id) => {
      setEditing(undefined)
      loadTemplates(id)
    },
  })

  // The placeholder/block catalogue is the same for every company, so it is
  // fetched once and reused by every template the editor opens.
  useEffect(() => {
    ;(async () => {
      try {
        setCatalogue(await bankAdviceTemplateApi.placeholders())
      } catch (err) {
        showToast(err.message || 'Failed to load the template catalogue.', 'danger')
      }
    })()
  }, [])

  const companyOptions = useOpt(companies, 'id', 'name')
  const refresh = useCallback(() => loadTemplates(companyId), [loadTemplates, companyId])

  const inEditor = editing !== undefined

  useEffect(() => {
    document.title = 'NEXORA | Bank Advice Templates'
  }, [])

  return (
    <PageAccessGuard featureName={FEATURE} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Bank Advice"
        title="Bank Advice Templates"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}>
        <div className="page-title-box">
          <div className="d-flex align-items-center gap-2">
            <BackButton
              fallbackUrl="/payroll/bank-advice"
              onClick={() => router.push('/payroll/bank-advice')}
            />
            <h4 className="mb-0 fw-semibold">Bank Advice Templates</h4>
          </div>
        </div>

        <FilterContainer>
          <Row className="g-2">
            <Col xs={12} sm={6} md={4} lg={3}>
              <CompanyFilter
                options={companyOptions}
                value={companyId}
                onChange={handleCompanyChange}
                valueKey="id"
                labelKey="name"
              />
            </Col>
          </Row>
        </FilterContainer>

        {!companyId ? (
          <Card>
            <CardBody className="text-center py-5 text-muted">
              Select a company to see the layouts its salary advices are printed from.
            </CardBody>
          </Card>
        ) : inEditor ? (
          <BankAdviceTemplateEditor
            template={editing}
            companyId={companyId}
            catalogue={catalogue}
            canUpdate={editing ? can.update : can.create}
            onCancel={() => setEditing(undefined)}
            onSaved={async () => {
              await refresh()
              setEditing(undefined)
            }}
          />
        ) : !catalogue ? (
          <Card>
            <CardBody className="text-center py-5 text-muted">
              <div className="spinner-border spinner-border-sm me-2" /> Loading the editor…
            </CardBody>
          </Card>
        ) : (
          <Card>
            <CardBody className="p-3">
              <TemplateCardGrid
                templates={templates}
                loading={loadingTemplates}
                can={can}
                api={bankAdviceTemplateApi}
                onEdit={setEditing}
                onCreate={() => setEditing(null)}
                onRefresh={refresh}
                heading="Bank Advice Templates"
                subHeading="A generated advice uses the default unless another is chosen."
                emptyTitle="No bank advice templates yet"
                emptyBody="A template decides how the salary advice letter reads — who it is addressed to, the sentence instructing the bank to debit your account, and which columns the employee schedule carries. Until one exists, advices print from the built-in layout."
                emptyIcon="solar:letter-broken"
                deleteTitle="Delete Bank Advice Template"
                deleteMessage="Delete this layout? Advices already printed keep the wording they were printed with, but future ones will fall back to the default."
                createLabel="New Template"
              />
            </CardBody>
          </Card>
        )}

        {!inEditor && companyId && templates.length > 0 && (
          <div className="text-muted fs-12 mt-2 d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:info-circle-broken" className="fs-14" />
            These letters print on your own letterhead paper, so no letterhead is drawn
            unless a template asks for one.
          </div>
        )}
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default BankAdviceTemplatesPage
