import { defineGuide } from '../../schema.js'

/**
 * ERP Signatory Engine — src/app/(admin)/erp-signatory/erp-signatory-engine/
 */
export default defineGuide({
  key: 'erp-signatory-engine',
  version: 1,
  updated: '2026-12-06',
  module: 'ERP Signatory',
  title: 'ERP Signatory Engine',
  route: '/erp-signatory/erp-signatory-engine',
  summary:
    'Configure approval engines that control how ERP and bridged HRM workflows move through sequential approval layers, manager overrides, and SLA time limits.',
  audience: 'System and ERP administrators.',
  sections: [
    {
      title: 'How signatory engines work',
      body: 'Each company can define one signatory engine per workflow task type (and optional location scope). The engine holds high-level routing rules—such as whether a Project Manager, Line Manager, or Department Head approves first—while its **Approval Layers** define the ordered chain of named signatories.',
    },
    {
      title: 'ERP models and HRM workflows together',
      body: 'The **Task Type** picker includes both native ERP documents (such as purchase orders, vouchers, and material issues) and bridged HRM workflows. Choose the workflow once when creating the engine; company and task type stay fixed afterward to protect approval history.',
    },
  ],
  actions: [
    {
      anchor: 'erp-signatory-engine.list',
      label: 'Signatory Engines table',
      does: 'Lists every engine for the active company with its task type, location scope, and creation date. Click an engine name to open its detail page and manage its approval layers.',
    },
    {
      anchor: 'erp-signatory-engine.list.create',
      label: 'Create Signatory Engine',
      does: 'Opens the form to bind a new approval engine to a company and workflow task type.',
      permission: 'create',
    },
    {
      anchor: 'erp-signatory-engine.list.search',
      label: 'Search',
      does: 'Filters engines by engine name or task type.',
    },
    {
      anchor: 'erp-signatory-engine.filters',
      label: 'Filter bar',
      does: 'Narrows the list by company and workflow task type.',
    },
    {
      anchor: 'erp-signatory-engine.filters.company',
      label: 'Company filter',
      does: 'Switches which company’s signatory engines are displayed.',
    },
    {
      anchor: 'erp-signatory-engine.filters.erp_signatory_content_type',
      label: 'Task Type filter',
      does: 'Filters engines to a single ERP document or bridged HRM workflow.',
    },
    {
      anchor: 'erp-signatory-engine.filters.reset',
      label: 'Reset filters',
      does: 'Clears the active task type and search filters.',
    },
    {
      anchor: 'erp-signatory-engine.create.submit',
      label: 'Create Engine',
      does: 'Saves the new signatory engine so you can add sequential approval layers on its detail page.',
      permission: 'create',
    },
  ],
  fields: [
    {
      anchor: 'erp-signatory-engine.create.field.company',
      group: 'Create Signatory Engine',
      label: 'Company',
      required: true,
      meaning: 'The company that owns this approval workflow. Automatically pre-selected when you only have access to one company.',
    },
    {
      anchor: 'erp-signatory-engine.create.field.task_content_type',
      group: 'Create Signatory Engine',
      label: 'Task Type',
      required: true,
      meaning: 'The ERP document model or bridged HRM workflow governed by this engine.',
      rules: 'Must be unique per company and location scope. Cannot be changed after creation.',
    },
    {
      anchor: 'erp-signatory-engine.create.field.name',
      group: 'Create Signatory Engine',
      label: 'Engine Name',
      required: true,
      meaning: 'A clear display name identifying this approval workflow.',
    },
    {
      anchor: 'erp-signatory-engine.create.field.is_active',
      group: 'Create Signatory Engine',
      label: 'Engine Active',
      meaning: 'Turns approval enforcement on or off for this engine.',
    },
    {
      anchor: 'erp-signatory-engine.create.field.rules',
      group: 'Create Signatory Engine',
      label: 'Routing & Override Rules',
      meaning: 'Optional flags that prepend Line Managers, Department Heads, or Project Managers as first signatories, or permit role/manager overrides.',
    },
    {
      anchor: 'erp-signatory-engine.create.field.time_limit',
      group: 'Create Signatory Engine',
      label: 'Enforce Approval Time Limit',
      meaning: 'Sets an optional SLA duration (days, hours, minutes, seconds) for signatories to act on pending tasks.',
      rules: 'When enabled, the total duration must be greater than zero.',
    },
    {
      anchor: 'erp-signatory-engine.create.field.description',
      group: 'Create Signatory Engine',
      label: 'Description',
      meaning: 'Optional administrative notes explaining when and how this workflow is used.',
    },
  ],
  flows: [
    {
      id: 'create-engine',
      title: 'Create a signatory engine',
      summary: 'Bind an approval engine to a workflow task type and configure routing rules.',
      steps: [
        {
          anchor: 'erp-signatory-engine.list.create',
          title: 'Open the create form',
          text: 'Click **Create Signatory Engine** in the page header.',
          next: 'click',
        },
        {
          anchor: 'erp-signatory-engine.create.field.task_content_type',
          title: 'Choose the task type',
          text: 'Search and pick the ERP document or HRM workflow this engine will govern.',
        },
        {
          anchor: 'erp-signatory-engine.create.field.name',
          title: 'Name the engine',
          text: 'Enter a clear name for the workflow engine.',
        },
        {
          anchor: 'erp-signatory-engine.create.field.rules',
          title: 'Configure routing rules',
          text: 'Toggle any first-signatory, override, or time-limit options needed.',
        },
        {
          anchor: 'erp-signatory-engine.create.submit',
          title: 'Save the engine',
          text: 'Click **Create Engine**, then open the new row to add its sequential approval layers.',
        },
      ],
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'ERP Signatory Engine',
      caption: 'All configured signatory engines for the active company.',
    },
  ],
  related: ['erp-signatory-engine/detail'],
})
