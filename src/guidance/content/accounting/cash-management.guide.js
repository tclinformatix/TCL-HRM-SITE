import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'cash-management',
  version: 1,
  updated: '2026-12-07',
  module: 'Accounting',
  title: 'Cash Management',
  route: '/accounting/cash-management',
  summary:
    'Monitor GL cash balance, restricted funds, outstanding cheques, and available liquidity across company bank accounts, and place temporary cash restrictions.',
  audience: 'Treasurers, cash managers, and finance controllers.',
  actions: [
    {
      anchor: 'cash-management.filters',
      label: 'Filter bar',
      does: 'Select a company to inspect live bank cash positions.',
    },
    {
      anchor: 'cash-management.filters.company',
      label: 'Company switcher',
      does: 'Loads GL balance, restrictions, and cheque float figures for the selected company.',
    },
    {
      anchor: 'cash-management.kpis',
      label: 'Liquidity summary tiles',
      does: 'Displays total GL Balance, Restricted Cash, Outstanding Cheques, and Available Balance.',
    },
    {
      anchor: 'cash-management.list',
      label: 'Cash Position table',
      does: 'Breaks down GL, restricted, outstanding cheque, and available balances per bank account.',
    },
    {
      anchor: 'cash-management.list.create',
      label: 'Restrict Cash',
      does: 'Creates a restricted cash tag earmarking funds on a chosen bank account.',
      permission: 'update',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Cash Position Overview',
      caption: 'Real-time treasury summary tiles and per-account liquidity breakdown.',
    },
  ],
  related: ['electronic-banking', 'chart-of-accounts'],
})
