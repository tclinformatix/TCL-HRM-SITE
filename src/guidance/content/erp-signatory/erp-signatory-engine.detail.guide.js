import { defineGuide } from '../../schema.js'

/**
 * ERP Signatory Engine Details — src/app/(admin)/erp-signatory/erp-signatory-engine/[id]/
 */
export default defineGuide({
  key: 'erp-signatory-engine/detail',
  version: 1,
  updated: '2026-12-06',
  module: 'ERP Signatory',
  title: 'Signatory Engine Details',
  route: '/erp-signatory/erp-signatory-engine/{engine}',
  entry: {
    row: 'erp-signatory-engine.list',
    route: '/erp-signatory/erp-signatory-engine',
  },
  summary:
    'Review an approval engine’s configuration, routing rules, and time limits, and manage its sequential approval layers and assigned signatories.',
  audience: 'System and ERP administrators.',
  sections: [
    {
      title: 'Sequential approval layers',
      body: 'Approval layers execute strictly in order: Layer 1 acts first, Layer 2 next, and so on. New layers are numbered automatically. To preserve chain integrity, layers must be deleted from the highest layer downward, and an engine cannot be deleted while it still has layers.',
    },
    {
      title: 'Immutable scope fields',
      body: 'An engine’s company, location scope, and workflow task type cannot be edited after creation. You can update its name, active status, routing flags, time limit, and description at any time.',
    },
  ],
  actions: [
    {
      anchor: 'erp-signatory-engine/detail.header',
      label: 'Engine header',
      does: 'Shows the engine title, company/location scope, active status badge, and **Edit**, **Delete**, and **Audit History** actions.',
    },
    {
      anchor: 'erp-signatory-engine/detail.stats',
      label: 'Summary KPI strip',
      does: 'Displays the bound task type, engine active status, SLA time limit, and count of enabled routing rules.',
    },
    {
      anchor: 'erp-signatory-engine/detail.overview',
      label: 'Engine Configuration card',
      does: 'Displays core engine metadata including task type, company, location scope, time limit, creation date, and description.',
    },
    {
      anchor: 'erp-signatory-engine/detail.rules',
      label: 'Routing, Override & Signatory Rules card',
      does: 'Shows the enabled or disabled state of every first-signatory, manager/role override, and time-limit rule.',
    },
    {
      anchor: 'erp-signatory-engine/detail.layers',
      label: 'Approval Layers table',
      does: 'Lists every approval layer for this engine in sequence. Add new layers, inspect assigned signatories, edit layer approvers, view layer audit history, or remove the top layer.',
    },
    {
      anchor: 'erp-signatory-engine/detail.edit.submit',
      label: 'Save Changes',
      does: 'Saves updates to the engine’s name, status, routing rules, time limit, and description.',
      permission: 'update',
    },
  ],
  fields: [
    {
      anchor: 'erp-signatory-engine/detail.edit.field.name',
      group: 'Edit Signatory Engine',
      label: 'Engine Name',
      required: true,
      meaning: 'Updates the display name of this signatory engine.',
    },
    {
      anchor: 'erp-signatory-engine/detail.edit.field.is_active',
      group: 'Edit Signatory Engine',
      label: 'Engine Active',
      meaning: 'Enables or pauses approval routing for this engine.',
    },
    {
      anchor: 'erp-signatory-engine/detail.edit.field.rules',
      group: 'Edit Signatory Engine',
      label: 'Routing & Override Rules',
      meaning: 'Updates first-signatory and override permissions on the workflow.',
    },
    {
      anchor: 'erp-signatory-engine/detail.edit.field.time_limit',
      group: 'Edit Signatory Engine',
      label: 'Enforce Approval Time Limit',
      meaning: 'Updates or disables the SLA deadline window for pending approvals.',
    },
    {
      anchor: 'erp-signatory-engine/detail.edit.field.description',
      group: 'Edit Signatory Engine',
      label: 'Description',
      meaning: 'Updates the administrative description of the engine.',
    },
  ],
  screens: [
    {
      id: 'detail',
      title: 'Signatory Engine Details',
      caption: 'Engine configuration, workflow rules, and sequential approval layers.',
    },
  ],
  related: ['erp-signatory-engine'],
})
