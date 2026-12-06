import { defineGuide } from '../../schema.js'

/**
 * Procurement Accounting Config — src/app/(admin)/procurement-management/procurement-accounting-config/
 */
export default defineGuide({
  key: 'procurement-accounting-config',
  version: 1,
  updated: '2026-12-06',
  module: 'Procurement Management',
  title: 'Procurement Accounting Config',
  route: '/procurement-management/procurement-accounting-config',
  summary:
    'Configure default GL clearing accounts, tax/variance accounts, default posting journals, and the three-way match price tolerance percentage per company.',
  audience: 'Finance managers, chief accountants, and ERP system administrators.',
  sections: [
    {
      title: 'Prerequisite: Company Accounting Config',
      body: 'Each company must already have its **Company Accounting Configuration** initialized before procurement accounts and journals can be saved here. Posted GRNs, Debit Notes, and Vendor Bills read these defaults automatically.',
    },
  ],
  actions: [
    {
      anchor: 'procurement-accounting-config.company',
      label: 'Company selector',
      does: 'Loads the active procurement GL accounts, journals, and price tolerance settings for the selected company.',
    },
    {
      anchor: 'procurement-accounting-config.form',
      label: 'Configuration form & audit history',
      does: 'Review or update default GR-IR clearing, AP, VAT, AIT, PPV, landed cost accounts, posting journals, and price tolerance percentage, or view model audit history.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'config',
      title: 'Procurement GL Accounts & Journals',
      caption: 'Company-level procurement accounting mapping and three-way matching tolerance.',
    },
  ],
  related: ['terms-and-conditions', 'raised-requisitions-for-purchase', 'comparative-statement'],
})
