import { defineGuide } from '../../schema.js'

export default defineGuide({
  key: 'sales-orders',
  version: 1,
  updated: '2026-12-07',
  module: 'Sales Management',
  title: 'Sales Orders',
  route: '/sales-management/sales-orders',
  summary:
    'Manage standard, service, own-project supply, inter-company, and blanket sales orders with automatic credit checks, stock reservation, and ERP signatory approval.',
  audience: 'Sales coordinators, order desk staff, and credit controllers.',
  actions: [
    {
      anchor: 'sales-orders.filters',
      label: 'Filter sales orders',
      does: 'Filter orders by company, order type, approval/fulfilment status, or search term.',
    },
    {
      anchor: 'sales-orders.filters.erp_sales_order_type',
      label: 'Order Type filter',
      does: 'Filters between Standard, Service, Supply to own project, Inter-company, and Blanket orders.',
    },
    {
      anchor: 'sales-orders.filters.erp_sales_order_status',
      label: 'Order Status filter',
      does: 'Isolates orders by Draft, Credit hold, Pending approval, Open, Partially delivered, Delivered, On hold, Closed, or Cancelled.',
    },
    {
      anchor: 'sales-orders.list',
      label: 'Sales Orders register',
      does: 'Shows order number and amendment suffix, customer, type, quotation link, total, and status.',
    },
    {
      anchor: 'sales-orders.list.create',
      label: 'New Sales Order',
      does: 'Opens the sales order composer with order-type controls, warehouses, and priced lines.',
      permission: 'create',
    },
    {
      anchor: 'sales-orders.create.submit',
      label: 'Create Sales Order',
      does: 'Validates order-type requirements and saves a Draft sales order.',
      permission: 'create',
    },
  ],
  screens: [
    {
      id: 'list',
      title: 'Sales Orders Register',
      caption: 'Order backlog across commercial, inter-company, and internal project fulfilment.',
    },
  ],
  related: ['sales-orders/detail', 'quotations', 'deliveries', 'sales-invoices'],
})
