import { defineGuide } from '../../schema.js'

/**
 * Company Relationships — src/app/(admin)/business-company/company-relationship/page.jsx
 * Field meanings checked against TCL HRM API business_company/models.py (CompanyRelationship).
 * Relationships are informational: they are not sent to ERP and nothing else depends on them.
 */
export default defineGuide({
  key: 'company-relationship',
  version: 1,
  updated: '2026-10-04',
  module: 'Business & Company',
  title: 'Company Relationships',
  route: '/business-company/company-relationship',
  summary:
    'Record how your companies relate to each other and to outside businesses: subsidiary, sister concern, partner, vendor, client. View them as a table or as a hierarchy tree. This is a record for reference; it does not change permissions, payroll or accounting.',
  audience: 'HR administrators and system administrators.',
  sections: [
    {
      title: 'Before you start',
      body: 'Both companies must already exist under **Company**. A relationship connects two different companies, so you need at least two.',
    },
    {
      title: 'Informational only',
      body: 'Relationships are not sent to ERP and no other page uses them. They document ownership and partnerships. The **Sister Concern** type here is a relationship you record yourself; it is separate from the “sister companies” shown for companies in the same Company Group.',
    },
  ],
  actions: [
    {
      anchor: 'company-relationship.view-table',
      label: 'Table View',
      does: 'Shows the relationships as a list you can search, filter and open.',
    },
    {
      anchor: 'company-relationship.view-tree',
      label: 'Hierarchy Tree',
      does: 'Shows the chosen company’s parents and subsidiaries as a tree. Click a company in the tree to focus on it.',
    },
    {
      anchor: 'company-relationship.filter.company',
      label: 'Company filter',
      does: 'Chooses the company whose relationships are shown.',
    },
    {
      anchor: 'company-relationship.filter.relationship_type',
      label: 'Relationship Type filter',
      does: 'Shows only one kind of relationship, such as Subsidiary or Vendor.',
    },
    {
      anchor: 'company-relationship.filter.status',
      label: 'Validity Status filter',
      does: '**Active Only** hides relationships whose end date has passed. **Expired / Inactive** shows only those.',
    },
    {
      anchor: 'company-relationship.filters.create',
      label: 'Create Relationship',
      does: 'Opens the form to record a relationship.',
      permission: 'create',
    },
    {
      anchor: 'company-relationship.filters.reset',
      label: 'Reset',
      does: 'Clears the Relationship Type and Validity Status filters.',
    },
    {
      anchor: 'company-relationship.filters.more',
      label: 'More Actions',
      does: 'Opens extra tools. **Feature Audit History** lists every change made to any relationship, by whom and when.',
      permission: 'audit-view-model',
    },
    {
      anchor: 'company-relationship.list.search',
      label: 'Search',
      does: 'Finds relationships by company name, type or notes as you type.',
    },
    {
      anchor: 'company-relationship.list',
      label: 'Inter-Company Relationships',
      does: 'One row per relationship. Click a row to open it. The row menu also has **Edit**, **Delete** and **Record Audit History**.',
    },
    {
      anchor: 'company-relationship.list.pagination',
      label: 'Pages',
      does: 'Moves between pages of results and changes how many rows each page shows.',
    },
    {
      anchor: 'company-relationship.create.submit',
      label: 'Create Relationship (in the form)',
      does: 'Saves the relationship. It stays disabled while the form shows a Configuration Notice.',
      permission: 'create',
    },
    {
      anchor: 'company-relationship.create.cancel',
      label: 'Cancel',
      does: 'Closes the form without saving.',
    },
  ],
  fields: [
    {
      anchor: 'company-relationship.create.field.preview',
      label: 'Corporate Connection Visualizer',
      meaning: 'A live picture of the relationship as you fill in the form: source company, relationship type, target company and ownership stake.',
    },
    {
      anchor: 'company-relationship.create.field.from_company',
      label: 'From Company (Source)',
      required: true,
      meaning: 'The company the relationship starts from. For a subsidiary, this is the parent.',
      rules: 'Cannot be changed after the relationship is created.',
    },
    {
      anchor: 'company-relationship.create.field.to_company',
      label: 'To Company (Target)',
      required: true,
      meaning: 'The company the relationship points to. For a subsidiary, this is the subsidiary.',
      rules: 'Must be a different company from the source. Cannot be changed after the relationship is created.',
    },
    {
      anchor: 'company-relationship.create.field.relationship_type',
      label: 'Relationship Type',
      required: true,
      meaning: 'Subsidiary, Sister Concern, Business Partner, Vendor, Client, Competitor or Other.',
      rules: 'The same pair of companies can only be linked once for each type.',
    },
    {
      anchor: 'company-relationship.create.field.ownership_percentage',
      label: 'Ownership Percentage (%)',
      meaning: 'The share of the target the source owns. The form highlights it for Subsidiary, but it is optional.',
      format: '0 to 100, up to two decimals.',
      example: '51.00',
    },
    {
      anchor: 'company-relationship.create.field.start_date',
      label: 'Start Date',
      meaning: 'When the relationship began. Optional.',
    },
    {
      anchor: 'company-relationship.create.field.end_date',
      label: 'End Date',
      meaning: 'When the relationship ended or will end. Optional. After this date the relationship counts as expired.',
      rules: 'Cannot be earlier than the Start Date.',
    },
    {
      anchor: 'company-relationship.create.field.description',
      label: 'Relationship Notes / Agreement Details',
      meaning: 'Terms, agreement references or any context worth keeping. Optional.',
    },
  ],
  flows: [
    {
      id: 'create-relationship',
      title: 'Record a relationship',
      steps: [
        {
          anchor: 'company-relationship.filters.create',
          title: 'Open the form',
          text: 'Click **Create Relationship**.',
          result: 'The form opens with the connection visualizer at the top.',
          next: 'click',
        },
        {
          anchor: 'company-relationship.create.field.from_company',
          title: 'Choose the source',
          text: 'In **From Company (Source)**, choose the company the relationship starts from.',
        },
        {
          anchor: 'company-relationship.create.field.to_company',
          title: 'Choose the target',
          text: 'In **To Company (Target)**, choose a different company.',
        },
        {
          anchor: 'company-relationship.create.field.relationship_type',
          title: 'Choose the type',
          text: 'In **Relationship Type**, choose how they relate. The visualizer updates.',
        },
        {
          anchor: 'company-relationship.create.submit',
          title: 'Save',
          text: 'Click **Create Relationship**.',
          result: 'The relationship appears in the list and in the hierarchy tree.',
        },
      ],
    },
    {
      id: 'view-hierarchy',
      title: 'See the group structure',
      steps: [
        {
          anchor: 'company-relationship.filter.company',
          title: 'Choose the company',
          text: 'In **Company**, choose the company you want to see.',
        },
        {
          anchor: 'company-relationship.view-tree',
          title: 'Switch to the tree',
          text: 'Click **Hierarchy Tree**.',
          result: 'The company’s parents and subsidiaries are drawn as a tree. Click **Table View** to go back.',
          next: 'click',
        },
      ],
    },
  ],
  screens: [
    { id: 'list', title: 'The Company Relationships page', caption: 'Table view.' },
    { id: 'tree', title: 'Hierarchy Tree view', open: ['company-relationship.view-tree'] },
    { id: 'create', title: 'Create Relationship', open: ['company-relationship.filters.create'] },
  ],
  faqs: [
    {
      q: 'Why can’t I save the relationship?',
      a: 'Check the **Configuration Notice**: the two companies must differ, the end date cannot be before the start date, and ownership must be between 0 and 100. The same pair can also only have one relationship of each type.',
    },
    {
      q: 'Can I change the companies after saving?',
      a: 'No. Delete the relationship and create a new one.',
    },
  ],
  related: ['company-relationship/detail', 'company', 'company-group'],
})
