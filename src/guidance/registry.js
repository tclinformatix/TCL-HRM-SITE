/**
 * Which pages have a guide, and how to load it.
 *
 * Each entry is a dynamic import, so webpack puts every guide in its own chunk
 * and a page downloads its guide only when the user asks for help (or when the
 * browser is idle after the help button has rendered -- see GuidanceContext).
 * This file is the only guidance code in a page's first-load JavaScript, so
 * keep it to one line per guide.
 *
 * Keys are MENU_ITEMS keys (src/assets/data/menu-items.js), which is what the
 * provider resolves from the URL. A sub-view that has no menu item of its own
 * -- a detail page, a wizard -- uses `<menuKey>/<view>` and passes it to
 * <PageTitle guideKey=… /> explicitly.
 *
 * Add a guide: create content/<module>/<key>.guide.js and add one line here.
 * The vitest suite (src/__tests__/guidance.test.js) checks both halves.
 */
export const GUIDE_LOADERS = {
  industry: () => import('./content/business-company/industry.guide.js'),
  'company-group': () => import('./content/business-company/company-group.guide.js'),
  'company-group/detail': () => import('./content/business-company/company-group.detail.guide.js'),
  company: () => import('./content/business-company/company.guide.js'),
  'company-location': () => import('./content/business-company/company-location.guide.js'),
  'company-location/detail': () => import('./content/business-company/company-location.detail.guide.js'),
  'company-department-type': () => import('./content/business-company/company-department-type.guide.js'),
  'company-department': () => import('./content/business-company/company-department.guide.js'),
  'company-department/detail': () => import('./content/business-company/company-department.detail.guide.js'),
  designation: () => import('./content/business-company/designation.guide.js'),
  'designation/detail': () => import('./content/business-company/designation.detail.guide.js'),
  'employee-id-settings': () => import('./content/business-company/employee-id-settings.guide.js'),
  'employee-id-settings/detail': () => import('./content/business-company/employee-id-settings.detail.guide.js'),
  'company-relationship': () => import('./content/business-company/company-relationship.guide.js'),
  'company-relationship/detail': () => import('./content/business-company/company-relationship.detail.guide.js'),
  'company/detail': () => import('./content/business-company/company.detail.guide.js'),
  'add-employee': () => import('./content/employees/add-employee.guide.js'),
  employee: () => import('./content/employees/employee.guide.js'),
  'employee/detail': () => import('./content/employees/employee.detail.guide.js'),
  'employee-salary-structures': () => import('./content/employees/employee-salary-structures.guide.js'),
  'employee-salary-structures/detail': () => import('./content/employees/employee-salary-structures.detail.guide.js'),
  'employee-allowances': () => import('./content/employees/employee-allowances.guide.js'),
  'employee-allowances/detail': () => import('./content/employees/employee-allowances.detail.guide.js'),
  'employee-deductions': () => import('./content/employees/employee-deductions.guide.js'),
  'employee-deductions/detail': () => import('./content/employees/employee-deductions.detail.guide.js'),
  'employee-hierarchy': () => import('./content/employees/employee-hierarchy.guide.js'),
  'employee-working-location-transfer-request': () => import('./content/employees/employee-working-location-transfer-request.guide.js'),
  'employee-working-location-transfer-request/detail': () => import('./content/employees/employee-working-location-transfer-request.detail.guide.js'),
  'employee-working-location-transfer-management': () => import('./content/employees/employee-working-location-transfer-management.guide.js'),
  'employee-working-location-transfer-management/detail': () => import('./content/employees/employee-working-location-transfer-management.detail.guide.js'),
  'attendance-settings': () => import('./content/attendance/attendance-settings.guide.js'),
  workshifts: () => import('./content/attendance/workshifts.guide.js'),
  'workshifts/detail': () => import('./content/attendance/workshifts.detail.guide.js'),
  holiday: () => import('./content/attendance/holiday.guide.js'),
  overtime: () => import('./content/attendance/overtime.guide.js'),
  'overtime/detail': () => import('./content/attendance/overtime.detail.guide.js'),
  'record-attendance': () => import('./content/attendance/record-attendance.guide.js'),
  'manual-attendance': () => import('./content/attendance/manual-attendance.guide.js'),
  'attendance-regularization-request': () => import('./content/attendance/attendance-regularization-request.guide.js'),
  'attendance-regularization-request/detail': () => import('./content/attendance/attendance-regularization-request.detail.guide.js'),
  'attendance-regularization': () => import('./content/attendance/attendance-regularization.guide.js'),
  'attendance-regularization/detail': () => import('./content/attendance/attendance-regularization.detail.guide.js'),
  'attendance-reports': () => import('./content/attendance/attendance-reports.guide.js'),
  'leave-policy': () => import('./content/leave/leave-policy.guide.js'),
  'leave-policy/detail': () => import('./content/leave/leave-policy.detail.guide.js'),
  'leave-signatory-layers': () => import('./content/leave/leave-signatory-layers.guide.js'),
  'leave-signatory-layers/detail': () => import('./content/leave/leave-signatory-layers.detail.guide.js'),
  'leave-balance': () => import('./content/leave/leave-balance.guide.js'),
  'leave-balance/detail': () => import('./content/leave/leave-balance.detail.guide.js'),
  'my-leave-requests': () => import('./content/leave/my-leave-requests.guide.js'),
  'my-leave-requests/detail': () => import('./content/leave/my-leave-requests.detail.guide.js'),
  'employee-leave-management': () => import('./content/leave/employee-leave-management.guide.js'),
  'employee-leave-management/detail': () => import('./content/leave/employee-leave-management.detail.guide.js'),
  'employee-encashment': () => import('./content/leave/employee-encashment.guide.js'),
  'employee-encashment/detail': () => import('./content/leave/employee-encashment.detail.guide.js'),
  'hr-encashment': () => import('./content/leave/hr-encashment.guide.js'),
  'hr-encashment/detail': () => import('./content/leave/hr-encashment.detail.guide.js'),
  'leave-reports': () => import('./content/leave/leave-reports.guide.js'),
  'employee-reports': () => import('./content/employees/employee-reports.guide.js'),
  'company-resignation-policy-settings': () => import('./content/offboarding/company-resignation-policy-settings.guide.js'),
  'company-resignation-policy-settings/detail': () => import('./content/offboarding/company-resignation-policy-settings.detail.guide.js'),
  'company-termination-policy-settings': () => import('./content/offboarding/company-termination-policy-settings.guide.js'),
  'company-termination-policy-settings/detail': () => import('./content/offboarding/company-termination-policy-settings.detail.guide.js'),
  'employee-resignation-request': () => import('./content/offboarding/employee-resignation-request.guide.js'),
  'employee-resignation-request/detail': () => import('./content/offboarding/employee-resignation-request.detail.guide.js'),
  'employee-resignation-management': () => import('./content/offboarding/employee-resignation-management.guide.js'),
  'employee-resignation-management/detail': () => import('./content/offboarding/employee-resignation-management.detail.guide.js'),
  'employee-termination-management': () => import('./content/offboarding/employee-termination-management.guide.js'),
  'employee-termination-management/detail': () => import('./content/offboarding/employee-termination-management.detail.guide.js'),
  'loan-settings': () => import('./content/loan/loan-settings.guide.js'),
  'loan-types': () => import('./content/loan/loan-types.guide.js'),
  'loan-types/detail': () => import('./content/loan/loan-types.detail.guide.js'),
  'loan-calculator': () => import('./content/loan/loan-calculator.guide.js'),
  'my-loans': () => import('./content/loan/my-loans.guide.js'),
  'my-loans/detail': () => import('./content/loan/my-loans.detail.guide.js'),
  'loan-management': () => import('./content/loan/loan-management.guide.js'),
  'loan-management/detail': () => import('./content/loan/loan-management.detail.guide.js'),
  'loan-repayments': () => import('./content/loan/loan-repayments.guide.js'),
  'loan-reports': () => import('./content/loan/loan-reports.guide.js'),
  'salary-grade': () => import('./content/salary/salary-grade.guide.js'),
  'salary-allowance-type': () => import('./content/salary/salary-allowance-type.guide.js'),
  'salary-deduction-type': () => import('./content/salary/salary-deduction-type.guide.js'),
  'salary-structures': () => import('./content/salary/salary-structures.guide.js'),
  'salary-structures/detail': () => import('./content/salary/salary-structures.detail.guide.js'),
  'bonus-types': () => import('./content/salary/bonus-types.guide.js'),
  'bonus-records': () => import('./content/salary/bonus-records.guide.js'),
  'bonus-records/detail': () => import('./content/salary/bonus-records.detail.guide.js'),
  'company-salary-appraisal-settings': () => import('./content/salary-appraisal/company-salary-appraisal-settings.guide.js'),
  'company-salary-appraisal-settings/detail': () => import('./content/salary-appraisal/company-salary-appraisal-settings.detail.guide.js'),
  'auto-created-appraisals': () => import('./content/salary-appraisal/auto-created-appraisals.guide.js'),
  'auto-created-appraisals/detail': () => import('./content/salary-appraisal/auto-created-appraisals.detail.guide.js'),
  'employee-salary-increment-request': () => import('./content/salary-appraisal/employee-salary-increment-request.guide.js'),
  'employee-salary-increment-request/detail': () => import('./content/salary-appraisal/employee-salary-increment-request.detail.guide.js'),
  'employee-salary-increment-management': () => import('./content/salary-appraisal/employee-salary-increment-management.guide.js'),
  'employee-salary-increment-management/detail': () => import('./content/salary-appraisal/employee-salary-increment-management.detail.guide.js'),
  'hr-salary-appraisal': () => import('./content/salary-appraisal/hr-salary-appraisal.guide.js'),
  'hr-salary-appraisal/detail': () => import('./content/salary-appraisal/hr-salary-appraisal.detail.guide.js'),
  'mess-fooding-config': () => import('./content/mess-fooding/mess-fooding-config.guide.js'),
  'mess-fooding-management': () => import('./content/mess-fooding/mess-fooding-management.guide.js'),
  'mess-fooding-management/detail': () => import('./content/mess-fooding/mess-fooding-management.detail.guide.js'),
  'employee-investment-request': () => import('./content/investment/employee-investment-request.guide.js'),
  'employee-investment-request/detail': () => import('./content/investment/employee-investment-request.detail.guide.js'),
  'employee-investment-management': () => import('./content/investment/employee-investment-management.guide.js'),
  'employee-investment-management/detail': () => import('./content/investment/employee-investment-management.detail.guide.js'),
  'salary-advance-settings': () => import('./content/salary-advance/salary-advance-settings.guide.js'),
  'my-advances': () => import('./content/salary-advance/my-advances.guide.js'),
  'my-advances/detail': () => import('./content/salary-advance/my-advances.detail.guide.js'),
  'salary-advance-management': () => import('./content/salary-advance/salary-advance-management.guide.js'),
  'salary-advance-management/detail': () => import('./content/salary-advance/salary-advance-management.detail.guide.js'),
  'salary-advance-reports': () => import('./content/salary-advance/salary-advance-reports.guide.js'),
  'payroll-payment-collection-settings': () => import('./content/salary-advance/payroll-payment-collection-settings.guide.js'),
  'my-payroll-payment-collection': () => import('./content/salary-advance/my-payroll-payment-collection.guide.js'),
  'my-payroll-payment-collection/detail': () => import('./content/salary-advance/my-payroll-payment-collection.detail.guide.js'),
  'employee-payroll-payment-collection-request': () => import('./content/salary-advance/employee-payroll-payment-collection-request.guide.js'),
  'employee-payroll-payment-collection-request/detail': () => import('./content/salary-advance/employee-payroll-payment-collection-request.detail.guide.js'),
  'emergency-advance-payout': () => import('./content/salary-advance/emergency-advance-payout.guide.js'),
  'emergency-advance-payout/detail': () => import('./content/salary-advance/emergency-advance-payout.detail.guide.js'),
  'erp-signatory-engine': () => import('./content/erp-signatory/erp-signatory-engine.guide.js'),
  'erp-signatory-engine/detail': () => import('./content/erp-signatory/erp-signatory-engine.detail.guide.js'),
  'project-reports': () => import('./content/erp-reports/project-reports.guide.js'),
  'project-financial-reports': () => import('./content/erp-reports/project-financial-reports.guide.js'),
  'requisition-reports': () => import('./content/erp-reports/requisition-reports.guide.js'),
  'procurement-reports': () => import('./content/erp-reports/procurement-reports.guide.js'),
  'sales-reports': () => import('./content/erp-reports/sales-reports.guide.js'),
  'production-reports': () => import('./content/erp-reports/production-reports.guide.js'),
  'accounting-reports': () => import('./content/erp-reports/accounting-reports.guide.js'),
  'inventory-reports': () => import('./content/erp-reports/inventory-reports.guide.js'),
  'requisition-list': () => import('./content/requisition/requisition-list.guide.js'),
  'requisition-list/detail': () => import('./content/requisition/requisition-list.detail.guide.js'),
  'approved-requisitions': () => import('./content/requisition/approved-requisitions.guide.js'),
  'daily-site-requisitions': () => import('./content/requisition/daily-site-requisitions.guide.js'),
  'requisition-summarizer': () => import('./content/requisition/requisition-summarizer.guide.js'),
  'vendor-types': () => import('./content/vendor/vendor-types.guide.js'),
  vendors: () => import('./content/vendor/vendors.guide.js'),
  'vendors/detail': () => import('./content/vendor/vendors.detail.guide.js'),
  'asset-category': () => import('./content/asset/asset-category.guide.js'),
  'asset-category/detail': () => import('./content/asset/asset-category.detail.guide.js'),
  'asset-sub-category': () => import('./content/asset/asset-sub-category.guide.js'),
  'asset-sub-category/detail': () => import('./content/asset/asset-sub-category.detail.guide.js'),
  'asset-subcategory-signatory': () => import('./content/asset/asset-subcategory-signatory.guide.js'),
  'asset-subcategory-signatory/detail': () => import('./content/asset/asset-subcategory-signatory.detail.guide.js'),
  asset: () => import('./content/asset/asset.guide.js'),
  'asset/detail': () => import('./content/asset/asset.detail.guide.js'),
  'all-asset-requests': () => import('./content/asset/all-asset-requests.guide.js'),
  'all-asset-requests/detail': () => import('./content/asset/all-asset-requests.detail.guide.js'),
  'all-asset-return-requests': () => import('./content/asset/all-asset-return-requests.guide.js'),
  'all-asset-return-requests/detail': () =>
    import('./content/asset/all-asset-return-requests.detail.guide.js'),
  'my-asset-requests': () => import('./content/asset/my-asset-requests.guide.js'),
  'my-asset-requests/detail': () => import('./content/asset/my-asset-requests.detail.guide.js'),
  'my-asset-return-requests': () => import('./content/asset/my-asset-return-requests.guide.js'),
  'my-asset-return-requests/detail': () =>
    import('./content/asset/my-asset-return-requests.detail.guide.js'),
  'asset-assignment': () => import('./content/asset/asset-assignment.guide.js'),
  'asset-assignment/detail': () => import('./content/asset/asset-assignment.detail.guide.js'),
  'asset-meter-reading': () => import('./content/asset/asset-meter-reading.guide.js'),
  'asset-meter-reading/detail': () => import('./content/asset/asset-meter-reading.detail.guide.js'),
  'asset-fuel-log': () => import('./content/asset/asset-fuel-log.guide.js'),
  'asset-fuel-log/detail': () => import('./content/asset/asset-fuel-log.detail.guide.js'),
  'asset-work-log': () => import('./content/asset/asset-work-log.guide.js'),
  'asset-work-log/detail': () => import('./content/asset/asset-work-log.detail.guide.js'),
  'asset-maintenance-plan': () => import('./content/asset/asset-maintenance-plan.guide.js'),
  'asset-maintenance-plan/detail': () => import('./content/asset/asset-maintenance-plan.detail.guide.js'),
  'project-types': () => import('./content/project/project-types.guide.js'),
  'project-types/detail': () => import('./content/project/project-types.detail.guide.js'),
  'work-type': () => import('./content/project/work-type.guide.js'),
  'work-type/detail': () => import('./content/project/work-type.detail.guide.js'),
  'work-breakdown': () => import('./content/project/work-breakdown.guide.js'),
  'work-breakdown/detail': () => import('./content/project/work-breakdown.detail.guide.js'),
  'project-works': () => import('./content/project/project-works.guide.js'),
  'project-signatory': () => import('./content/project/project-signatory.guide.js'),
  project: () => import('./content/project/project.guide.js'),
  'project/detail': () => import('./content/project/project.detail.guide.js'),
  'boq-management': () => import('./content/project/boq-management.guide.js'),
  'boq-management/detail': () => import('./content/project/boq-management.detail.guide.js'),
  'boq-items': () => import('./content/project/boq-items.guide.js'),
  'budget-management': () => import('./content/project/budget-management.guide.js'),
  'budget-management/detail': () => import('./content/project/budget-management.detail.guide.js'),
  'budget-items': () => import('./content/project/budget-items.guide.js'),
  'unit-of-measurement': () => import('./content/inventory/unit-of-measurement.guide.js'),
  'unit-of-measurement/detail': () =>
    import('./content/inventory/unit-of-measurement.detail.guide.js'),
  'uom-conversion': () => import('./content/inventory/uom-conversion.guide.js'),
  'uom-conversion/detail': () => import('./content/inventory/uom-conversion.detail.guide.js'),
  'item-category': () => import('./content/inventory/item-category.guide.js'),
  'item-category/detail': () => import('./content/inventory/item-category.detail.guide.js'),
  'item-sub-category': () => import('./content/inventory/item-sub-category.guide.js'),
  'item-sub-category/detail': () => import('./content/inventory/item-sub-category.detail.guide.js'),
  'adjustment-reason-accounts': () =>
    import('./content/inventory/adjustment-reason-accounts.guide.js'),
  item: () => import('./content/inventory/item.guide.js'),
  'item/detail': () => import('./content/inventory/item.detail.guide.js'),
  'warehouse-management': () => import('./content/inventory/warehouse-management.guide.js'),
  'warehouse-management/detail': () =>
    import('./content/inventory/warehouse-management.detail.guide.js'),
  'opening-stock': () => import('./content/inventory/opening-stock.guide.js'),
  'opening-stock/detail': () => import('./content/inventory/opening-stock.detail.guide.js'),
  'manage-meterials-received': () =>
    import('./content/inventory/manage-meterials-received.guide.js'),
  'manage-meterials-received/detail': () =>
    import('./content/inventory/manage-meterials-received.detail.guide.js'),
  'qc-inspection': () => import('./content/inventory/qc-inspection.guide.js'),
  'qc-inspection/detail': () => import('./content/inventory/qc-inspection.detail.guide.js'),
  'debit-note': () => import('./content/inventory/debit-note.guide.js'),
  'debit-note/detail': () => import('./content/inventory/debit-note.detail.guide.js'),
  'material-issue': () => import('./content/inventory/material-issue.guide.js'),
  'material-issue/detail': () => import('./content/inventory/material-issue.detail.guide.js'),
  'stock-adjustment': () => import('./content/inventory/stock-adjustment.guide.js'),
  'stock-adjustment/detail': () => import('./content/inventory/stock-adjustment.detail.guide.js'),
  'physical-count': () => import('./content/inventory/physical-count.guide.js'),
  'physical-count/detail': () => import('./content/inventory/physical-count.detail.guide.js'),
  'stock-transfer': () => import('./content/inventory/stock-transfer.guide.js'),
  'stock-transfer/detail': () => import('./content/inventory/stock-transfer.detail.guide.js'),
  'stock-management': () => import('./content/inventory/stock-management.guide.js'),
  'warehouse-stock-balance': () =>
    import('./content/inventory/warehouse-stock-balance.guide.js'),
  'inventory-stock-ledger': () =>
    import('./content/inventory/inventory-stock-ledger.guide.js'),
  'stock-analytics': () => import('./content/inventory/stock-analytics.guide.js'),
  'inventory-gl-reconciliation': () =>
    import('./content/inventory/inventory-gl-reconciliation.guide.js'),
  'inventory-gl-reconciliation/detail': () =>
    import('./content/inventory/inventory-gl-reconciliation.detail.guide.js'),
  'procurement-accounting-config': () =>
    import('./content/procurement/procurement-accounting-config.guide.js'),
  'terms-and-conditions': () =>
    import('./content/procurement/terms-and-conditions.guide.js'),
  'terms-and-conditions/detail': () =>
    import('./content/procurement/terms-and-conditions.detail.guide.js'),
  'raised-requisitions-for-purchase': () =>
    import('./content/procurement/raised-requisitions-for-purchase.guide.js'),
  'raised-requisitions-for-purchase/detail': () =>
    import('./content/procurement/raised-requisitions-for-purchase.detail.guide.js'),
  'request-for-quotation': () =>
    import('./content/procurement/request-for-quotation.guide.js'),
  'request-for-quotation/detail': () =>
    import('./content/procurement/request-for-quotation.detail.guide.js'),
  'supplier-quotation': () =>
    import('./content/procurement/supplier-quotation.guide.js'),
  'supplier-quotation/detail': () =>
    import('./content/procurement/supplier-quotation.detail.guide.js'),
  'comparative-statement': () =>
    import('./content/procurement/comparative-statement.guide.js'),
  'comparative-statement/detail': () =>
    import('./content/procurement/comparative-statement.detail.guide.js'),
  'purchase-order': () =>
    import('./content/procurement/purchase-order.guide.js'),
  'purchase-order/detail': () =>
    import('./content/procurement/purchase-order.detail.guide.js'),
  'vendor-bill': () =>
    import('./content/procurement/vendor-bill.guide.js'),
  'vendor-bill/detail': () =>
    import('./content/procurement/vendor-bill.detail.guide.js'),
  'vendor-adjustment': () =>
    import('./content/procurement/vendor-adjustment.guide.js'),
  'vendor-adjustment/detail': () =>
    import('./content/procurement/vendor-adjustment.detail.guide.js'),
  'sales-configuration': () =>
    import('./content/sales/sales-configuration.guide.js'),
  'customer-groups': () =>
    import('./content/sales/customer-groups.guide.js'),
  'payment-terms': () =>
    import('./content/sales/payment-terms.guide.js'),
  customers: () =>
    import('./content/sales/customers.guide.js'),
  'customers/detail': () =>
    import('./content/sales/customers.detail.guide.js'),
  'price-lists': () =>
    import('./content/sales/price-lists.guide.js'),
  'price-lists/detail': () =>
    import('./content/sales/price-lists.detail.guide.js'),
  quotations: () =>
    import('./content/sales/quotations.guide.js'),
  'quotations/detail': () =>
    import('./content/sales/quotations.detail.guide.js'),
  'sales-orders': () =>
    import('./content/sales/sales-orders.guide.js'),
  'sales-orders/detail': () =>
    import('./content/sales/sales-orders.detail.guide.js'),
  deliveries: () =>
    import('./content/sales/deliveries.guide.js'),
  'deliveries/detail': () =>
    import('./content/sales/deliveries.detail.guide.js'),
  'sales-invoices': () =>
    import('./content/sales/sales-invoices.guide.js'),
  'sales-invoices/detail': () =>
    import('./content/sales/sales-invoices.detail.guide.js'),
  'sales-returns': () =>
    import('./content/sales/sales-returns.guide.js'),
  'sales-returns/detail': () =>
    import('./content/sales/sales-returns.detail.guide.js'),
  'credit-notes': () =>
    import('./content/sales/credit-notes.guide.js'),
  'credit-notes/detail': () =>
    import('./content/sales/credit-notes.detail.guide.js'),
  'debit-notes': () =>
    import('./content/sales/debit-notes.guide.js'),
  'debit-notes/detail': () =>
    import('./content/sales/debit-notes.detail.guide.js'),
  'write-offs': () =>
    import('./content/sales/write-offs.guide.js'),
  intercompany: () =>
    import('./content/sales/intercompany.guide.js'),
  'intercompany/detail': () =>
    import('./content/sales/intercompany.detail.guide.js'),
  receivables: () =>
    import('./content/sales/receivables.guide.js'),
  revenue: () =>
    import('./content/sales/revenue.guide.js'),
  collections: () =>
    import('./content/sales/collections.guide.js'),
  'production-configuration': () =>
    import('./content/production/production-configuration.guide.js'),
  'work-centers': () => import('./content/production/work-centers.guide.js'),
  'work-centers/detail': () =>
    import('./content/production/work-centers.detail.guide.js'),
  routings: () => import('./content/production/routings.guide.js'),
  'routings/detail': () => import('./content/production/routings.detail.guide.js'),
  bom: () => import('./content/production/bom.guide.js'),
  'bom/detail': () => import('./content/production/bom.detail.guide.js'),
  'production-orders': () =>
    import('./content/production/production-orders.guide.js'),
  'production-orders/detail': () =>
    import('./content/production/production-orders.detail.guide.js'),
  'production-execution': () =>
    import('./content/production/production-execution.guide.js'),
  'production-execution/detail': () =>
    import('./content/production/production-execution.detail.guide.js'),
  'production-costing': () =>
    import('./content/production/production-costing.guide.js'),
  'production-overhead': () =>
    import('./content/production/production-overhead.guide.js'),
  'production-overhead/detail': () =>
    import('./content/production/production-overhead.detail.guide.js'),
  'production-mrp': () => import('./content/production/production-mrp.guide.js'),
  'production-mrp/detail': () =>
    import('./content/production/production-mrp.detail.guide.js'),

  // Accounting Masters, Payroll Bridge & Banking (PR 6A + PR 6B + PR 6C)
  'payroll-accounting': () =>
    import('./content/accounting/payroll-accounting.guide.js'),
  'voucher-type-management': () =>
    import('./content/accounting/voucher-type-management.guide.js'),
  'cash-management': () =>
    import('./content/accounting/cash-management.guide.js'),
  'electronic-banking': () =>
    import('./content/accounting/electronic-banking.guide.js'),
  'chart-of-accounts': () =>
    import('./content/accounting/chart-of-accounts.guide.js'),
  'bank-management': () =>
    import('./content/accounting/bank-management.guide.js'),
  'bank-reconciliation': () =>
    import('./content/accounting/bank-reconciliation.guide.js'),
  'cheque-management': () =>
    import('./content/accounting/cheque-management.guide.js'),
  'voucher-management': () =>
    import('./content/accounting/voucher-management.guide.js'),
  'payment-management': () =>
    import('./content/accounting/payment-management.guide.js'),
  'receipt-management': () =>
    import('./content/accounting/receipt-management.guide.js'),
}

export const hasGuide = (key) => Boolean(key && Object.prototype.hasOwnProperty.call(GUIDE_LOADERS, key))

const cache = new Map()

/**
 * Loads a guide once; later calls share the same promise. A failed load is
 * evicted so the next click can retry (a chunk can fail on a flaky network).
 * @returns {Promise<import('./schema').Guide|null>}
 */
export const loadGuide = (key) => {
  if (!hasGuide(key)) return Promise.resolve(null)
  if (!cache.has(key)) {
    const promise = GUIDE_LOADERS[key]()
      .then((mod) => mod.default)
      .catch((err) => {
        cache.delete(key)
        throw err
      })
    cache.set(key, promise)
  }
  return cache.get(key)
}
