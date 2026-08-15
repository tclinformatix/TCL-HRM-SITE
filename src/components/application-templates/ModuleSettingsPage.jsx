'use client'

import { useCallback, useEffect, useState } from 'react'
import { Card, CardBody } from 'react-bootstrap'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import PageTitle from '@/components/ui/PageTitle'
import CardTabs from '@/components/ui/CardTabs'
import CompanyFilter from '@/components/ui/CompanyFilter'
import FilterContainer from '@/components/ui/FilterContainer'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import useModulePermissions from '@/hooks/useModulePermissions'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import applicationTemplateApi from '@/utils/applicationTemplateApi'
import GeneralSettingsCard from './GeneralSettingsCard'
import TemplateListTab from './TemplateListTab'
import TemplateEditor from './TemplateEditor'

/**
 * ModuleSettingsPage — the whole settings page for one borrowing module.
 *
 * Loan and Salary Advance settings differ only in a module string: the same
 * three approval/document switches, the same template model, the same editor.
 * The page is written once and bound by `MODULE_CONFIG`, so the two route files
 * are a few lines each — the same shape as the report hubs.
 */
const ModuleSettingsPage = ({ moduleConfig }) => {
  const { featureName, module, title, subName } = moduleConfig
  const { can, loading: permissionsLoading } = useModulePermissions(featureName)

  const [activeTab, setActiveTab] = useState('general')
  const [settings, setSettings] = useState(null)
  const [templates, setTemplates] = useState([])
  const [catalogue, setCatalogue] = useState(null)
  const [loadingTemplates, setLoadingTemplates] = useState(false)
  const [editing, setEditing] = useState(undefined) // undefined = list, null = new, object = edit
  const [apiError, setApiError] = useState(null)

  // ── data ──────────────────────────────────────────────────────────────────
  const loadCompanyData = useCallback(async (companyId) => {
    if (!companyId) return
    setLoadingTemplates(true)
    try {
      const [settingsData, templateList] = await Promise.all([
        applicationTemplateApi.getSettings(module, companyId),
        applicationTemplateApi.list(module, companyId),
      ])
      setSettings(settingsData)
      setTemplates(Array.isArray(templateList) ? templateList : [])
    } catch (err) {
      if (err.status === 404 || err.status === 500) setApiError(err)
      else showToast(err.message || 'Failed to load settings.', 'danger')
    } finally {
      setLoadingTemplates(false)
    }
  }, [module])

  const {
    companies,
    companyId,
    loading: initLoading,
    handleCompanyChange,
  } = useCompanyFilter(
    () => applicationTemplateApi.getCompanies(module),
    {
      onCompanySelected: (id) => {
        setEditing(undefined)
        loadCompanyData(id)
      },
    },
  )

  // The placeholder/block catalogue is per-module, not per-company, so it is
  // fetched once and reused by every template the editor opens.
  useEffect(() => {
    ;(async () => {
      try {
        setCatalogue(await applicationTemplateApi.placeholders(module))
      } catch (err) {
        showToast(err.message || 'Failed to load the template catalogue.', 'danger')
      }
    })()
  }, [module])

  const companyOptions = useOpt(companies, 'id', 'name')

  const refresh = useCallback(() => loadCompanyData(companyId), [loadCompanyData, companyId])

  const tabs = [
    { eventKey: 'general', label: 'General', icon: 'solar:settings-broken' },
    {
      eventKey: 'templates',
      label: 'Application Templates',
      icon: 'solar:documents-broken',
      badge: templates.length || undefined,
    },
  ]

  const inEditor = editing !== undefined

  return (
    <PageAccessGuard featureName={featureName} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName={subName}
        title={title}
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}>
        <PageTitle title={title} />

        <FilterContainer>
          <div style={{ minWidth: '260px', maxWidth: '340px' }}>
            <CompanyFilter
              options={companyOptions}
              value={companyId}
              onChange={handleCompanyChange}
            />
          </div>
        </FilterContainer>

        {!companyId ? (
          <Card>
            <CardBody className="text-center py-5 text-muted">
              Select a company to configure its {moduleConfig.noun.toLowerCase()} settings.
            </CardBody>
          </Card>
        ) : inEditor ? (
          <TemplateEditor
            template={editing}
            moduleConfig={moduleConfig}
            companyId={companyId}
            catalogue={catalogue}
            canUpdate={editing ? can.update : can.create}
            onCancel={() => setEditing(undefined)}
            onSaved={async () => {
              await refresh()
              setEditing(undefined)
            }}
          />
        ) : (
          <Card>
            <CardBody className="p-0">
              <div className="px-3 pt-3">
                <CardTabs tabs={tabs} activeKey={activeTab} onSelect={setActiveTab} />
              </div>
              <div className="p-3">
                {activeTab === 'general' ? (
                  <GeneralSettingsCard
                    moduleConfig={moduleConfig}
                    companyId={companyId}
                    settings={settings}
                    canUpdate={can.update || can.create}
                    onSaved={setSettings}
                  />
                ) : !catalogue ? (
                  <div className="text-center py-5 text-muted">
                    <div className="spinner-border spinner-border-sm me-2" /> Loading the editor…
                  </div>
                ) : (
                  <TemplateListTab
                    templates={templates}
                    loading={loadingTemplates}
                    moduleConfig={moduleConfig}
                    can={can}
                    enforceDefault={Boolean(settings?.enforce_default_template)}
                    onEdit={setEditing}
                    onCreate={() => setEditing(null)}
                    onRefresh={refresh}
                  />
                )}
              </div>
            </CardBody>
          </Card>
        )}

        {activeTab === 'templates' && !inEditor && templates.length > 0 && (
          <div className="text-muted fs-12 mt-2 d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:info-circle-broken" className="fs-14" />
            The Download Application button on a {moduleConfig.noun.toLowerCase()} uses the default
            template{settings?.enforce_default_template ? '' : ', unless the user picks another'}.
          </div>
        )}
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default ModuleSettingsPage
