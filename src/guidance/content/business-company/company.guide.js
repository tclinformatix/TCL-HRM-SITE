import { defineGuide } from '../../schema.js'

/**
 * Company Management — src/app/(admin)/business-company/company/page.jsx
 * Field meanings checked against TCL HRM API business_company/models.py (Company).
 */
export default defineGuide({
  key: 'company',
  version: 2,
  updated: '2026-10-04',
  module: 'Business & Company',
  title: 'Company Management',
  route: '/business-company/company',
  summary:
    'Every legal entity your organisation runs in Nexora is a company. Employees, locations, payroll and accounting all belong to a company, so this is usually the first thing set up. Use this page to find companies, add a new one and open a company to see or change its details.',
  audience: 'HR administrators and system administrators.',
  sections: [
    {
      title: 'Before you start',
      body: 'Create the **Company Group** and **Industries** first if you use them — the create form only lets you pick from ones that already exist.',
    },
    {
      title: 'What the list shows',
      body: 'One row per company you have access to, with its type, group, location, creation date and status. Click a row to open the company.',
    },
    {
      title: 'After you save a company',
      body: 'The company is sent to ERP automatically, so ERP modules can use it. Next: add its **Locations**, give roles access to it under **Role Management** (non-administrators do not see a new company until their role scope includes it), and set up its **Accounting Configuration** in ERP.',
    },
  ],
  actions: [
    {
      anchor: 'company.filters.create',
      label: 'Create Company',
      does: 'Opens the form to add a new company. When you save, Nexora opens the new company’s detail page.',
      permission: 'create',
    },
    {
      anchor: 'company.filter.company_type',
      label: 'Company Type filter',
      does: 'Shows only companies of the chosen legal type, such as Private Limited Company.',
    },
    {
      anchor: 'company.filter.status',
      label: 'Status filter',
      does: 'Shows only companies with the chosen status, such as Active or Inactive.',
    },
    {
      anchor: 'company.filters.reset',
      label: 'Reset',
      does: 'Clears the Company Type and Status filters. It is greyed out while no filter is applied.',
    },
    {
      anchor: 'company.filters.more',
      label: 'More Actions',
      does: 'Opens extra tools. **Feature Audit History** lists every change made to any company, by whom and when.',
      permission: 'audit-view-model',
    },
    {
      anchor: 'company.list.search',
      label: 'Search',
      does: 'Finds companies by name, short name, company type, city, country or status as you type.',
    },
    {
      anchor: 'company.list',
      label: 'Company List',
      does: 'Click a row to open that company. The row menu also has **View Details** and **Record Audit History** (the change log of that one company).',
    },
    {
      anchor: 'company.list.pagination',
      label: 'Pages',
      does: 'Moves between pages of results and changes how many rows each page shows.',
    },
    {
      anchor: 'company.create.tab.general',
      label: 'General & Legal tab',
      does: 'Names, legal identity, type, group, status and industries. **Company Name** and **Company Type** are here.',
    },
    {
      anchor: 'company.create.tab.contact',
      label: 'Contact & Location tab',
      does: 'Email, phone, website and the head-office address.',
    },
    {
      anchor: 'company.create.tab.statements',
      label: 'Statements & Narrative tab',
      does: 'Tagline, description, mission and vision.',
    },
    {
      anchor: 'company.create.tab.brand',
      label: 'Brand Assets tab',
      does: 'Logos and favicon used to brand the company in Nexora.',
    },
    {
      anchor: 'company.create.submit',
      label: 'Create Company (in the form)',
      does: 'Checks the form and saves the company. If something is missing, Nexora switches to the tab with the problem and marks the field.',
      permission: 'create',
    },
    {
      anchor: 'company.create.cancel',
      label: 'Cancel',
      does: 'Closes the form without saving. Anything typed is discarded.',
    },
  ],
  fields: [
    // General & Legal
    {
      anchor: 'company.create.field.name',
      group: 'General & Legal',
      label: 'Company Name',
      required: true,
      meaning: 'The name people in your organisation know the company by. It is what Nexora shows in menus, lists and reports.',
      example: 'Tanvir Constructions Limited',
    },
    {
      anchor: 'company.create.field.legal_name',
      group: 'General & Legal',
      label: 'Legal Name',
      meaning: 'The exact name on the certificate of incorporation. Used on formal documents.',
      example: 'Tanvir Constructions Limited',
    },
    {
      anchor: 'company.create.field.trading_name',
      group: 'General & Legal',
      label: 'Trading Name',
      meaning: 'The name the company trades under, if it differs from the legal name ("doing business as").',
    },
    {
      anchor: 'company.create.field.short_name',
      group: 'General & Legal',
      label: 'Short Name',
      meaning: 'A short label for the company, used where space is tight. It is **not** used to build Employee IDs — that is the Employee ID Prefix below.',
      format: 'Up to 50 characters.',
      example: 'TCL',
    },
    {
      anchor: 'company.create.field.employee_id_prefix',
      group: 'General & Legal',
      label: 'Employee ID Prefix',
      meaning: 'The text every Employee ID in this company starts with. If you leave it empty, the first three letters of the company name are used.',
      format: 'Up to 10 characters.',
      example: 'TCL-',
      rules: 'Employee bulk upload rejects any Employee ID that does not start with this prefix. Decide on it before adding employees.',
    },
    {
      anchor: 'company.create.field.company_type',
      group: 'General & Legal',
      label: 'Company Type',
      required: true,
      meaning: 'The legal form of the company, such as Private Limited Company, Partnership or Non-Profit Organization.',
    },
    {
      anchor: 'company.create.field.company_group',
      group: 'General & Legal',
      label: 'Company Group',
      meaning: 'The group of companies this one belongs to, for organisations that run several companies. Leave it empty for a stand-alone company.',
      rules: 'Only existing groups are listed. Create one under **Business & Company › Company Group**.',
    },
    {
      anchor: 'company.create.field.status',
      group: 'General & Legal',
      label: 'Status',
      meaning: 'Whether the company is operating: **Active**, **Inactive**, **Suspended** or **Dissolved**. New companies start as Active.',
    },
    {
      anchor: 'company.create.field.registration_number',
      group: 'General & Legal',
      label: 'Registration Number',
      meaning: 'The number the company registrar issued when the company was incorporated.',
    },
    {
      anchor: 'company.create.field.tax_id',
      group: 'General & Legal',
      label: 'Tax ID / TIN / BIN',
      meaning: 'The company’s tax identification number (TIN) or business identification number (BIN) for VAT.',
    },
    {
      anchor: 'company.create.field.founded_date',
      group: 'General & Legal',
      label: 'Founded Date',
      meaning: 'The date the company was established.',
    },
    {
      anchor: 'company.create.field.is_parent_company',
      group: 'General & Legal',
      label: 'Is Parent / Holding Company',
      meaning: 'Turn on if this company owns or controls the other companies in its group.',
    },
    {
      anchor: 'company.create.field.industries',
      group: 'General & Legal',
      label: 'Associated Industries',
      meaning: 'The industries the company works in. You can pick several.',
      rules: 'Only existing industries are listed. Create one under **Business & Company › Industry**.',
    },
    // Contact & Location
    {
      anchor: 'company.create.field.email',
      group: 'Contact & Location',
      label: 'Email Address',
      meaning: 'The company’s general contact email.',
      example: 'info@example.com',
      rules: 'Must be a valid email address.',
    },
    {
      anchor: 'company.create.field.phone',
      group: 'Contact & Location',
      label: 'Phone Number',
      meaning: 'The company’s main phone number, with country code.',
      example: '+880 9638-993333',
    },
    {
      anchor: 'company.create.field.website',
      group: 'Contact & Location',
      label: 'Official Website',
      meaning: 'The company’s website.',
      example: 'https://example.com',
      rules: 'Must be a valid web address. "https://" is added if you leave it out.',
    },
    {
      anchor: 'company.create.field.address_line1',
      group: 'Contact & Location',
      label: 'Address Line 1',
      meaning: 'Street address of the registered or head office: building, street, floor.',
    },
    {
      anchor: 'company.create.field.address_line2',
      group: 'Contact & Location',
      label: 'Address Line 2',
      meaning: 'Extra address detail such as suite, unit or area. Optional.',
    },
    {
      anchor: 'company.create.field.country',
      group: 'Contact & Location',
      label: 'Country',
      meaning: 'The country the company is registered in.',
      rules: 'Changing the country clears the City field.',
    },
    {
      anchor: 'company.create.field.city',
      group: 'Contact & Location',
      label: 'City',
      meaning: 'The city of the head office.',
      rules: 'Pick from the list for the chosen country, or click **Type manually** if the city is not listed.',
    },
    {
      anchor: 'company.create.field.state_province',
      group: 'Contact & Location',
      label: 'State / Province',
      meaning: 'State, province or division of the head office.',
      example: 'Dhaka',
    },
    {
      anchor: 'company.create.field.postal_code',
      group: 'Contact & Location',
      label: 'Postal Code',
      meaning: 'Postal or ZIP code of the head office.',
      example: '1205',
    },
    // Statements & Narrative
    {
      anchor: 'company.create.field.tag_line',
      group: 'Statements & Narrative',
      label: 'Tagline',
      meaning: 'A one-line slogan for the company.',
    },
    {
      anchor: 'company.create.field.description',
      group: 'Statements & Narrative',
      label: 'Company Description',
      meaning: 'A short overview of what the company does.',
    },
    {
      anchor: 'company.create.field.mission_statement',
      group: 'Statements & Narrative',
      label: 'Mission Statement',
      meaning: 'The company’s purpose: what it does and for whom.',
    },
    {
      anchor: 'company.create.field.vision_statement',
      group: 'Statements & Narrative',
      label: 'Vision Statement',
      meaning: 'Where the company wants to be in the long term.',
    },
    // Brand Assets
    {
      anchor: 'company.create.field.brand_assets',
      group: 'Brand Assets',
      label: 'Logos and favicon',
      meaning: 'Images Nexora uses to brand this company: **Main Logo** (1080×1080), **Banner Logo** (2048×2048), **Small Icon** (180×180), **Monochrome** (1080×1080) and **Favicon** (32×32).',
      format: 'PNG, JPEG, SVG or WebP. The favicon also accepts ICO.',
      rules: 'Drag a file onto a tile or click the tile to choose one. All logos are optional.',
    },
  ],
  flows: [
    {
      id: 'create-company',
      title: 'Add a new company',
      summary: 'Only **Company Name** and **Company Type** are required. Everything else can be added later from the company’s page.',
      steps: [
        {
          anchor: 'company.filters.create',
          title: 'Open the form',
          text: 'Click **Create Company**.',
          result: 'The **Create Company** form opens on the **General & Legal** tab.',
          next: 'click',
        },
        {
          anchor: 'company.create.field.name',
          title: 'Name the company',
          text: 'In **Company Name**, type the name people know the company by.',
          fill: 'Demo Engineering Ltd',
        },
        {
          anchor: 'company.create.field.company_type',
          title: 'Choose the legal form',
          text: 'In **Company Type**, choose the company’s legal form.',
        },
        {
          anchor: 'company.create.field.employee_id_prefix',
          title: 'Optional: set the Employee ID prefix',
          text: 'In **Employee ID Prefix**, type the text every Employee ID should start with.',
          fill: 'DEL-',
        },
        {
          anchor: 'company.create.tab.contact',
          title: 'Optional: add contact details',
          text: 'Open the **Contact & Location** tab and fill in email, phone and address.',
          next: 'click',
        },
        {
          anchor: 'company.create.field.email',
          title: 'Optional: company email',
          text: 'In **Email Address**, type the company’s general contact email.',
          fill: 'info@demo-engineering.example',
        },
        {
          anchor: 'company.create.submit',
          title: 'Save',
          text: 'Click **Create Company**.',
          result: 'The company is saved and its detail page opens. If a field needs fixing, the form switches to that tab and marks it.',
        },
      ],
    },
    {
      id: 'find-company',
      title: 'Find a company',
      steps: [
        {
          anchor: 'company.list.search',
          title: 'Search',
          text: 'Type part of the name, short name, city or country in **Search**.',
          result: 'The list narrows as you type.',
        },
        {
          anchor: 'company.filter.status',
          title: 'Optional: filter',
          text: 'Pick a **Company Type** or **Status** to narrow the list further. Click **Reset** to clear the filters.',
        },
        {
          anchor: 'company.list',
          title: 'Open it',
          text: 'Click the company’s row.',
          result: 'The company’s detail page opens.',
        },
      ],
    },
  ],
  screens: [
    { id: 'list', title: 'The Company Management page', caption: 'Find, filter and open companies.' },
    {
      id: 'create-general',
      title: 'Create Company — General & Legal',
      open: ['company.filters.create'],
    },
    {
      id: 'create-contact',
      title: 'Create Company — Contact & Location',
      open: ['company.filters.create', 'company.create.tab.contact'],
    },
    {
      id: 'create-statements',
      title: 'Create Company — Statements & Narrative',
      open: ['company.filters.create', 'company.create.tab.statements'],
    },
    {
      id: 'create-brand',
      title: 'Create Company — Brand Assets',
      open: ['company.filters.create', 'company.create.tab.brand'],
    },
  ],
  faqs: [
    {
      q: 'Why can’t I see the Create Company button?',
      a: 'Your role does not have the **create** permission for Company. Ask a system administrator to grant it.',
    },
    {
      q: 'Why are some companies missing from the list?',
      a: 'You only see companies your role or user permissions give you access to. Check the Status filter too — it may be hiding inactive companies.',
    },
    {
      q: 'Can I change the Employee ID Prefix later?',
      a: 'Yes, from the company’s detail page. Existing Employee IDs are not renamed, so new and old employees will have different prefixes.',
    },
    {
      q: 'The company group or industry I need is not in the list.',
      a: 'Create it first under **Business & Company › Company Group** or **Industry**, then reopen the form.',
    },
  ],
  related: ['company-group', 'industry', 'company/detail', 'company-location'],
})
