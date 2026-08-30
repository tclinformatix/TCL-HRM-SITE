'use client'

import TemplateCardGrid from '@/components/document-templates/TemplateCardGrid'
import applicationTemplateApi from '@/utils/applicationTemplateApi'

/**
 * TemplateListTab — the company's application templates for one module.
 *
 * The grid itself is `TemplateCardGrid`, shared with the bank advice template
 * list. What is left here is the copy that only makes sense for an application:
 * what a template decides, and what happens to downloads while none exists.
 */
const TemplateListTab = ({
  templates,
  loading,
  moduleConfig,
  can,
  enforceDefault,
  onEdit,
  onCreate,
  onRefresh,
}) => {
  const noun = moduleConfig.noun.toLowerCase()

  return (
    <TemplateCardGrid
      templates={templates}
      loading={loading}
      can={can}
      api={applicationTemplateApi}
      onEdit={onEdit}
      onCreate={onCreate}
      onRefresh={onRefresh}
      heading="Application Templates"
      subHeading={enforceDefault
        ? 'Enforced — every download uses the default template.'
        : 'Users may pick any active template when downloading.'}
      emptyTitle="No application templates yet"
      emptyBody={`A template decides how a ${noun} application prints — the applicant’s stated reason, their salary context, their prior borrowing conduct and the approval signatures. Until one exists, downloads fall back to the built-in layout.`}
      deleteTitle="Delete Application Template"
      deleteMessage={`Delete this ${noun} application template? Documents already downloaded keep their layout.`}
      createLabel="New Template"
    />
  )
}

export default TemplateListTab
