'use client'

import { useCallback, useMemo } from 'react'
import TemplateEditorShell from '@/components/document-templates/TemplateEditorShell'
import applicationTemplateApi from '@/utils/applicationTemplateApi'
import ApplicationPreview from './ApplicationPreview'
import BlockForm, { blockIcon, blockLabel } from './BlockForm'

/**
 * TemplateEditor — the loan / salary-advance application template editor.
 *
 * The chrome (block list, reordering, style controls, debounced live preview,
 * save) lives in `TemplateEditorShell`, shared with the bank advice editor.
 * What is left here is what is actually specific to an application: which API
 * it talks to, the module it belongs to, and the fact that a loan template may
 * not carry the advance module's history block.
 */

const MODULE_HISTORY_BLOCKS = { LOAN: 'loan_history', SALARY_ADVANCE: 'advance_history' }

const TemplateEditor = ({
  template,          // null when creating
  moduleConfig,
  companyId,
  catalogue,         // placeholders / block types / request+salary fields / default blocks
  canUpdate,
  onSaved,
  onCancel,
}) => {
  const BlockFormComponent = useCallback(
    ({ block, onChange, catalogue: cat }) => (
      <BlockForm
        block={block}
        onChange={onChange}
        placeholders={cat?.placeholders || []}
        requestFields={cat?.request_fields || []}
        salaryFields={cat?.salary_fields || []}
      />
    ), [])

  // A loan template asking for `advance_history` is far more often a copy-paste
  // from the other module than a deliberate choice — the backend refuses it, so
  // the picker must not offer it.
  const filterAddableBlocks = useCallback((types) => {
    const foreign = Object.values(MODULE_HISTORY_BLOCKS)
      .filter((type) => type !== moduleConfig.historyBlock)
    return types.filter((type) => !foreign.includes(type))
  }, [moduleConfig.historyBlock])

  const buildPayload = useCallback((meta, blocks) => ({
    ...meta, company: companyId, module: moduleConfig.module, blocks,
  }), [companyId, moduleConfig.module])

  const buildPreviewPayload = useCallback((meta, blocks) => ({
    company: companyId,
    module: moduleConfig.module,
    name: meta.name || 'Draft',
    blocks,
    accent_color: meta.accent_color,
    body_font_size: meta.body_font_size,
    show_company_logo: meta.show_company_logo,
    show_letterhead: meta.show_letterhead,
  }), [companyId, moduleConfig.module])

  const metaDefaults = useMemo(
    () => ({ show_company_logo: true, show_letterhead: true }), [])

  return (
    <TemplateEditorShell
      template={template}
      companyId={companyId}
      canUpdate={canUpdate}
      onSaved={onSaved}
      onCancel={onCancel}
      catalogue={catalogue}
      api={applicationTemplateApi}
      blockLabel={blockLabel}
      blockIcon={blockIcon}
      BlockFormComponent={BlockFormComponent}
      PreviewComponent={ApplicationPreview}
      metaDefaults={metaDefaults}
      switches={[
        { key: 'show_company_logo', label: 'Company logo' },
        { key: 'show_letterhead', label: 'Letterhead' },
      ]}
      buildPayload={buildPayload}
      buildPreviewPayload={buildPreviewPayload}
      filterAddableBlocks={filterAddableBlocks}
      noun={`${moduleConfig.noun} Application`}
    />
  )
}

export default TemplateEditor
