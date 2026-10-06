'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Modal, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useMenuPermissionContext } from '@/context/MenuPermissionContext';
import { usePageTransition } from '@/context/PageTransitionContext';
import { MENU_ITEMS } from '@/assets/data/menu-items';

import BaseURL from '@/components/utils/BaseURL';
import { authManager, secureTokenManager } from '@/utils/secureTokenManager';

// Full fallback dictionary of protected view permissions from /api/system_manager/common-properties/view-permissions/
const DEFAULT_PROTECTED_PERMISSIONS = {
  "accounting": "Accounting",
  "accounting-configuration": "Accounting Configuration",
  "accounting-reports": "Accounting Reports",
  "add-employee": "Add Employee",
  "adjustment-reason-accounts": "Adjustment Reason Accounts",
  "all-asset-requests": "All Asset Requests",
  "all-asset-return-requests": "All Asset Return Requests",
  "analytics": "Analytics",
  "approval-center": "Approval Center",
  "approval-reports": "Approval Reports",
  "approved-requisitions": "Approved Requisitions",
  "asset": "Assets",
  "asset-assignment": "Asset Assignments",
  "asset-category": "Asset Category",
  "asset-field-requirement": "Asset Field Requirement",
  "asset-fuel-log": "Asset Fuel Log",
  "asset-maintenance-plan": "Asset Maintenance Plan",
  "asset-management": "Asset Management",
  "asset-meter-reading": "Asset Meter Reading",
  "asset-return-request": "Asset Return Request",
  "asset-sub-category": "Asset Sub Category",
  "asset-subcategory-signatory": "Asset Sub Category Signatory",
  "asset-work-log": "Asset Work Log",
  "attendance": "Attendance",
  "attendance-regularization": "Employee Regularization",
  "attendance-regularization-request": "Regularization Request",
  "attendance-reports": "Attendance Reports",
  "attendance-settings": "Attendance Settings",
  "auto-created-appraisals": "Auto Created Appraisals",
  "bank-accounts": "Bank Accounts",
  "bank-advice": "Bank Advice",
  "bank-advice-templates": "Bank Advice Templates",
  "bank-management": "Bank Management",
  "bank-reconciliation": "Bank Reconciliation",
  "bank-statements": "Bank Statements",
  "batch": "Batch",
  "billing-ipc": "Billing IPC",
  "billing-ra": "Billing RA",
  "billing-revrec": "Billing RevRec",
  "bin-location": "Bin Location",
  "bonus-records": "Bonus Records",
  "bonus-types": "Bonus Types",
  "boq-items": "BOQ Items",
  "boq-management": "BOQ Management",
  "budget-items": "Budget Items",
  "budget-management": "Budget Management",
  "business-company": "Business & Company",
  "cash-management": "Cash Management",
  "chart-of-accounts": "Chart of Accounts",
  "cheque-book": "Cheque Book",
  "cheque-management": "Cheque Management",
  "company": "Company",
  "company-department": "Company Department",
  "company-department-type": "Company Department Type",
  "company-group": "Company Group",
  "company-holiday": "Company Holiday",
  "company-location": "Company Location",
  "company-relationship": "Company Relationship",
  "company-salary-appraisal-settings": "Settings",
  "comparative-statement": "Comparative Statement",
  "construction-and-wip": "Construction & WIP",
  "construction-billing": "Construction Billing",
  "construction-contract": "Construction Contract",
  "construction-measurement": "Construction Measurement",
  "construction-site": "Construction Site",
  "construction-subcontracts": "Subcontracts",
  "construction-vouchers": "Construction Vouchers",
  "core-hr": "Core HR",
  "daily-site-requisitions": "Daily Site Requisitions",
  "dashboards": "Dashboards",
  "debit-note": "Debit Note",
  "deposit-slip": "Deposit Slip",
  "designation": "Designation",
  "electronic-banking": "Electronic Banking",
  "employee": "Employee",
  "employee-allowances": "Employee Benefits",
  "employee-deductions": "Employee Deductions",
  "employee-bank-information": "Employee Bank Information",
  "employee-contact-information": "Employee Contact Information",
  "employee-educational-information": "Employee Educational Information",
  "employee-emergency-contact-information": "Employee Emergency Contact Information",
  "employee-encashment": "Employee Encashment Management",
  "employee-hierarchy": "Employee Hierarchy",
  "employee-id-settings": "Employee Id Settings",
  "employee-investment-management": "Employee Investment Management",
  "employee-investment-request": "My Investment Requests",
  "employee-leave": "Employee Leave Request",
  "employee-leave-management": "Employee Leave Management",
  "employee-list": "Employee List",
  "employee-loan-request": "Employee Loan Requests",
  "employee-medical-history": "Employee Medical History",
  "employee-nationality-information": "Employee Nationality Information",
  "employee-payroll-payment-collection-request": "Employee Early Payouts",
  "employee-permissions": "Employee Permissions",
  "employee-personal-information": "Employee Personal Information",
  "employee-police-case-information": "Employee Police Case Information",
  "employee-reports": "Employee Reports",
  "employee-resignation": "My Resignation Requests",
  "employee-role-assign": "Employee Role Assign",
  "employee-salary-advance": "Employee Salary Advance",
  "employee-salary-advance-request": "Employee Advance Requests",
  "employee-salary-increment-request": "Increment Request",
  "employee-salary-structures": "Employee Salary Structures",
  "employee-specific-holiday": "Employee Specific Holiday",
  "employee-specific-holidays": "Employee Specific Holidays",
  "employee-work-experience": "Employee Work Experience",
  "employee-work-schedule": "Employee Work Schedule",

  "employees": "Employees",
  "erp-signatory": "ERP Signatory",
  "erp-signatory-engine": "Engine",
  "erp-signatory-layers": "Layers",
  "finance-analytics": "Finance & Accounting",
  "generate-documents": "Generate Documents",
  "holiday": "Holiday",
  "hr-analytics": "HR Analytics",
  "hr-dashboard": "HR Dashboard",
  "hr-encashment": "Employee Encashment Management",
  "hr-leave-requests": "HR Leave Requests",
  "hr-salary-appraisal": "HR Salary Appraisal",
  "industry": "Industry",
  "inventory-analytics": "Inventory Analytics",
  "inventory-gl-reconciliation": "GL Reconciliation",
  "inventory-management": "Inventory Management",
  "inventory-reports": "Inventory Reports",
  "inventory-stock-ledger": "Inventory Stock Ledger",
  "investment-management": "Investment Management",
  "item": "Item",
  "item-category": "Item Category",
  "item-sub-category": "Item Sub Category",
  "leave-approval": "Leave Approval",
  "leave-balance": "Leave Balance",
  "leave-management": "Leave Management",
  "leave-policy": "Leave Policy",
  "leave-reports": "Leave Reports",
  "leave-signatory-layers": "Signatory Layers",
  "loan": "Loan",
  "loan-analytics": "Loan Analytics",
  "loan-calculator": "Loan Calculator",
  "loan-management": "Loan Management",
  "loan-repayments": "Loan Repayments",
  "loan-reports": "Loan Reports",
  "loan-settings": "Settings",
  "loan-types": "Loan Types",
  "manage-meterials-received": "Manage Materials Received",
  "manual-attendance": "Manual Attendance",
  "manual-tax": "Manual Tax",
  "material-issue": "Material Issue",
  "mess-fooding": "Mess Fooding",
  "mess-fooding-config": "Mess Fooding Config",
  "mess-fooding-management": "Mess Fooding Management",
  "my-advances": "My Advances",
  "my-asset-requests": "My Asset Requests",
  "my-asset-return-requests": "My Asset Return Requests",
  "my-attendance-report": "My Attendance Report",
  "my-encashment-requests": "My Encashment Requests",
  "my-investment-requests": "My Investment Requests",
  "my-leave-requests": "My Leave Requests",
  "my-loans": "My Loans",
  "my-payroll-payment-collection": "My Early Payouts",
  "opening-stock": "Opening Stock",
  "overtime": "Overtime",
  "overtime-record": "Overtime Record",
  "overtime-records": "Overtime Records",
  "overtime-type": "Overtime Type",
  "overtime-types": "Overtime Types",
  "pay-period": "Pay Period",
  "payables-reports": "Payables Reports",
  "payment-management": "Payments",
  "payment-method-management": "Payment Method Management",
  "payroll": "Payroll",
  "payroll-accounting": "Payroll Accounting",
  "payroll-analytics": "Payroll Analytics",
  "payroll-approval": "Payroll Approval",
  "payroll-payment-collection-settings": "Early Payout Settings",
  "payroll-record-management": "Payroll Record",
  "payroll-reports": "Payroll Reports",
  "payroll-run-management": "Payroll Run",
  "payroll-settings": "Payroll Settings",
  "payroll-signatory": "Payroll Signatory",
  "pdc-register": "PDC Register",
  "permissions": "Permissions",
  "pf-dashboard": "Portfolio Cockpit",
  "pf-reports": "Dashboards & Reports",
  "physical-count": "Physical Count",
  "planning-calendar": "Calendars",
  "planning-forecasting": "Planning & Forecasting",
  "planning-portfolio": "Portfolios & Programs",
  "planning-program": "Projects",
  "planning-wip": "Work in Progress (WIP)",
  "portfolio-business-units": "Portfolio Business Units",
  "portfolio-categories": "Portfolio Categories",
  "portfolio-goals": "Portfolio Goals",
  "portfolio-hierarchy": "Portfolio Hierarchy",
  "portfolio-templates": "Portfolio Templates",
  "print-templates": "Print Templates",
  "procurement-accounting-config": "Procurement Accounting Config",
  "procurement-analytics": "Procurement Analytics",
  "procurement-management": "Procurement Management",
  "procurement-reports": "Procurement Reports",
  "project": "Project",
  "project-ai-insights": "Project AI Insights",
  "project-analytics": "Project Analytics",
  "project-baseline": "Project Baseline",
  "project-budget": "Project Budget",
  "project-change-request": "Project Change Request",
  "project-construction": "Project Construction",
  "project-financial-reports": "Project Financial Reports",
  "project-forecast": "Project Forecast",
  "project-management": "Project Management",
  "project-overview": "Project Overview",
  "project-planning-profile": "Project Planning Profile",
  "project-quality": "Project Quality",
  "project-reports": "Project Reports",
  "project-risk": "Project Risk",
  "project-schedule": "Project Schedule",
  "project-scope": "Project Scope",
  "project-signatory": "Project Signatory",
  "project-stakeholder": "Project Stakeholder",
  "project-strategic-alignment": "Project Strategic Alignment",
  "project-types": "Project Types",
  "project-works": "Project Works",
  "purchase-order": "Purchase Order",
  "purchase-order-line-items": "Purchase Order Line Items",
  "qc-inspection": "Quality Control Inspection",
  "raised-requisitions-for-purchase": "Raised Requisitions For Purchase",
  "receipt-management": "Receipts",
  "reconcile-entry": "Reconcile Entry",
  "reconciliations": "Reconciliations",
  "record-attendance": "Attendance Records",
  "request-for-quotation": "Request For Quotation (RFQ)",
  "requisition": "Requisition",
  "requisition-analytics": "Requisition Analytics",
  "requisition-list": "Requisition List",
  "requisition-management": "Requisition Management",
  "requisition-reports": "Requisition Reports",
  "requisition-summarizer": "Requisition Summarizer",
  "resource-allocation": "Resource Allocation",
  "resource-optimiser": "Resource Optimiser",
  "resource-optimization": "Resource Optimization",
  "resource-planning": "Resource Pool",
  "resource-skill": "Resource Skill",
  "resource-team": "Resource Team",
  "role-management": "Role Management",
  "role-permissions": "Role Permissions",
  "salary": "Salary",
  "salary-advance": "Salary Advance",
  "salary-advance-management": "Advance Management",
  "salary-advance-reports": "Advance Reports",
  "salary-advance-settings": "Settings",
  "salary-allowance-type": "Salary Allowance Types",
  "salary-appraisal": "Salary Appraisal",
  "salary-deduction-type": "Salary Deduction Types",
  "salary-grade": "Salary Grades",
  "salary-grades": "Salary Grades",
  "salary-increment-approval": "Approval",
  "salary-increment-signatory-layer": "Signatory Layer",
  "salary-structures": "Salary Structures",
  "serial": "Serial",
  "settings": "Settings",
  "signatory-layers": "Signatory Layers",
  "site-daily-progress": "Site Daily Progress",
  "site-equipment": "Site Equipment",
  "site-norm": "Site Norm",
  "site-reconciliation": "Site Reconciliation",
  "stock-adjustment": "Stock Adjustment",
  "stock-analytics": "Stock Analytics",
  "stock-management": "Stock Management",
  "stock-transfer": "Stock Transfer",
  "subcontract-material": "Subcontract Material",
  "subcontract-packages": "Subcontract Packages",
  "subcontract-work-orders": "Subcontract Work Orders",
  "subledger_policy": "Subledger Policy",
  "subsidiary_entity": "Subsidiary Entity",
  "subsidiary_ledger": "Subsidiary Ledger",
  "supplier": "Supplier",
  "supplier-quotation": "Supplier Quotation",
  "tax-brackets": "Tax Brackets",
  "tax-management": "Tax Management",
  "tax-summary": "Tax Summary",
  "terms-and-conditions": "Terms & Conditions",
  "top-sheet": "Top Sheet",
  "unit-of-measurement": "Unit of Measurement",
  "uom-conversion": "UOM Conversion",
  "vendor-bill": "Vendor Bills",
  "vendor-adjustment": "Vendor Adjustments",
  "vendor-management": "Vendor Management",
  "vendor-type": "Vendor Type",
  "vendor-types": "Vendor Types",
  "vendors": "Vendors",
  "voucher-management": "Voucher Management",
  "voucher-type-management": "Voucher Type Management",
  "warehouse-management": "Warehouse Management",
  "warehouse-stock-balance": "Warehouse Stock Balance",
  "wip-ledger": "WIP Ledger",
  "wip-relief": "WIP Relief",
  "wip-report": "WIP Report",
  "work-breakdown": "Work Breakdown",
  "work-type": "Work Type",
  "workshifts": "Workshifts"
};

// Comprehensive list of all internal page tabs across ERP & HRM modules
const QUICK_SUPPLEMENTARY_ITEMS = [
  // ==========================================
  // ---------- ACCOUNTING MODULE TABS ----------
  // ==========================================

  // Accounting Configuration Steps
  {
    key: 'tab-module-gl-wiring',
    label: 'Module GL Wiring',
    url: '/accounting/accounting-configuration?step=module-gl',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Module GL Wiring'],
    icon: 'solar:link-circle-broken',
    searchTerms: 'gl wiring module gl wiring procurement treasury assets general ledger default accounts journals gr-ir ap purchase accounts tax vat accounts'
  },
  {
    key: 'tab-procurement-gl',
    label: 'Procurement GL Wiring',
    url: '/accounting/accounting-configuration?step=module-gl',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Module GL Wiring', 'Procurement'],
    icon: 'solar:link-circle-broken',
    searchTerms: 'procurement gl wiring gr-ir goods received not invoiced purchase returns rejected goods vendor bill'
  },
  {
    key: 'tab-treasury-gl',
    label: 'Treasury GL Wiring',
    url: '/accounting/accounting-configuration?step=module-gl',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Module GL Wiring', 'Treasury'],
    icon: 'solar:link-circle-broken',
    searchTerms: 'treasury gl wiring bank cash transfer settlement payment receipt journal accounts'
  },
  {
    key: 'tab-assets-gl',
    label: 'Assets GL Wiring',
    url: '/accounting/accounting-configuration?step=module-gl',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Module GL Wiring', 'Assets'],
    icon: 'solar:link-circle-broken',
    searchTerms: 'assets gl wiring fixed assets depreciation accumulated depreciation asset disposal'
  },
  {
    key: 'tab-cost-centers',
    label: 'Cost Centers Setup',
    url: '/accounting/accounting-configuration?step=cost-centers',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Cost Centers'],
    icon: 'solar:pie-chart-2-broken',
    searchTerms: 'cost center cost centers cc type short name project tagging profit center accounting setup'
  },
  {
    key: 'tab-tax-codes',
    label: 'Tax Codes & VAT',
    url: '/accounting/accounting-configuration?step=tax-code',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Tax Codes'],
    icon: 'solar:tag-price-broken',
    searchTerms: 'tax codes tax code vat ait withholding rate gl account tax type input vat'
  },
  {
    key: 'tab-subledger-policy',
    label: 'Sub-ledger Policies',
    url: '/accounting/accounting-configuration?step=subledger-policy',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Sub-ledger Policies'],
    icon: 'solar:shield-check-broken',
    searchTerms: 'subledger policy sub-ledger policies control accounts ap supplier ar customer tagging rules'
  },
  {
    key: 'tab-subsidiary-entities',
    label: 'Subsidiary Entities',
    url: '/accounting/accounting-configuration?step=subsidiary-entity',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Subsidiary Entities'],
    icon: 'solar:users-group-rounded-broken',
    searchTerms: 'subsidiary entities suppliers customers registry gl line tagging'
  },
  {
    key: 'tab-currency-setup',
    label: 'Currency Setup',
    url: '/accounting/accounting-configuration?step=currency',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Currency'],
    icon: 'solar:dollar-broken',
    searchTerms: 'currency functional base foreign currencies exchange symbol code'
  },
  {
    key: 'tab-fx-rates',
    label: 'FX Exchange Rates',
    url: '/accounting/accounting-configuration?step=fxrate',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'FX Rates'],
    icon: 'solar:card-transfer-broken',
    searchTerms: 'fx rates exchange rates foreign currency conversion multi-currency'
  },
  {
    key: 'tab-fiscal-year',
    label: 'Fiscal Year Setup',
    url: '/accounting/accounting-configuration?step=fiscalyear',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Fiscal Year'],
    icon: 'solar:calendar-broken',
    searchTerms: 'fiscal year financial year active year accounting calendar'
  },
  {
    key: 'tab-fiscal-periods',
    label: 'Fiscal Periods',
    url: '/accounting/accounting-configuration?step=fiscalperiod',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Fiscal Periods'],
    icon: 'solar:calendar-date-broken',
    searchTerms: 'fiscal periods monthly quarterly periods open closed posting periods'
  },

  // Payroll Accounting Config Tabs
  {
    key: 'tab-payroll-accounts',
    label: 'Payroll Accounts Setup',
    url: '/accounting/payroll-accounting-config?tab=accounts',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'payroll-accounting',
    breadcrumbs: ['Accounting', 'Payroll Accounting', 'Accounts'],
    icon: 'solar:wallet-money-broken',
    searchTerms: 'payroll accounting accounts basic salary expense overtime bonus payable tax'
  },
  {
    key: 'tab-payroll-components',
    label: 'Component Accounts Mapping',
    url: '/accounting/payroll-accounting-config?tab=components',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'payroll-accounting',
    breadcrumbs: ['Accounting', 'Payroll Accounting', 'Component Accounts'],
    icon: 'solar:checklist-minimalistic-broken',
    searchTerms: 'payroll components component accounts allowances deductions mapping gl'
  },
  {
    key: 'tab-payroll-locations',
    label: 'Location Cost Centres Mapping',
    url: '/accounting/payroll-accounting-config?tab=locations',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'payroll-accounting',
    breadcrumbs: ['Accounting', 'Payroll Accounting', 'Location Cost Centres'],
    icon: 'solar:map-point-broken',
    searchTerms: 'payroll locations location cost centers mapping branch site cost centers'
  },

  // Bank Management Tabs
  {
    key: 'tab-bank-list',
    label: 'Banks Directory',
    url: '/accounting/bank-management?tab=banks',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'bank-management',
    breadcrumbs: ['Accounting', 'Bank Management', 'Banks'],
    icon: 'solar:buildings-2-broken',
    searchTerms: 'banks bank directory branch swift routing bank list'
  },
  {
    key: 'tab-bank-accounts',
    label: 'Bank Accounts',
    url: '/accounting/bank-management?tab=accounts',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'bank-management',
    breadcrumbs: ['Accounting', 'Bank Management', 'Bank Accounts'],
    icon: 'solar:card-broken',
    searchTerms: 'bank accounts account number iban gl ledger currency balance active accounts'
  },

  // Cheque Management Tabs
  {
    key: 'tab-cheque-register',
    label: 'Cheque Register',
    url: '/accounting/cheque-management?tab=register',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'cheque-management',
    breadcrumbs: ['Accounting', 'Cheque Management', 'Cheque Register'],
    icon: 'solar:bill-list-broken',
    searchTerms: 'cheque register checks check status issued cleared cancelled bounced'
  },
  {
    key: 'tab-pdc-register',
    label: 'PDC Register (Post-Dated Cheques)',
    url: '/accounting/cheque-management?tab=pdc',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'cheque-management',
    breadcrumbs: ['Accounting', 'Cheque Management', 'PDC Register'],
    icon: 'solar:calendar-mark-broken',
    searchTerms: 'pdc register post dated cheques maturity date pending cheques deposit'
  },
  {
    key: 'tab-cheque-books',
    label: 'Cheque Books',
    url: '/accounting/cheque-management?tab=books',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'cheque-management',
    breadcrumbs: ['Accounting', 'Cheque Management', 'Cheque Books'],
    icon: 'solar:notebook-broken',
    searchTerms: 'cheque books checkbook leaves series starting ending leaf bank book'
  },
  {
    key: 'tab-deposit-slips',
    label: 'Deposit Slips',
    url: '/accounting/cheque-management?tab=slips',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'cheque-management',
    breadcrumbs: ['Accounting', 'Cheque Management', 'Deposit Slips'],
    icon: 'solar:bill-check-broken',
    searchTerms: 'deposit slips bank deposit banking receipts pay in slip'
  },
  {
    key: 'tab-cheque-templates',
    label: 'Cheque Print Templates',
    url: '/accounting/cheque-management?tab=templates',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'cheque-management',
    breadcrumbs: ['Accounting', 'Cheque Management', 'Print Templates'],
    icon: 'solar:ruler-pen-broken',
    searchTerms: 'cheque print templates layout printing coordinates bank payee dimensions'
  },

  // Bank Reconciliation Tabs
  {
    key: 'tab-reconcile-entry',
    label: 'Manual Reconcile Entry',
    url: '/accounting/bank-reconciliation?tab=manual',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'bank-reconciliation',
    breadcrumbs: ['Accounting', 'Bank Reconciliation', 'Reconcile Entry'],
    icon: 'solar:checklist-broken',
    searchTerms: 'reconcile entry manual reconciliation match statement transaction voucher gl'
  },
  {
    key: 'tab-bank-statements',
    label: 'Bank Statements',
    url: '/accounting/bank-reconciliation?tab=statements',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'bank-reconciliation',
    breadcrumbs: ['Accounting', 'Bank Reconciliation', 'Bank Statements'],
    icon: 'solar:document-text-broken',
    searchTerms: 'bank statements statement upload lines debit credit statement balance'
  },
  {
    key: 'tab-reconciliations-history',
    label: 'Reconciliation Batches & History',
    url: '/accounting/bank-reconciliation?tab=recons',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'bank-reconciliation',
    breadcrumbs: ['Accounting', 'Bank Reconciliation', 'Reconciliations'],
    icon: 'solar:checklist-minimalistic-broken',
    searchTerms: 'reconciliations history batches matched transactions variance reconciled statements'
  },

  // Accounting Reports Hub & Explorers
  {
    key: 'tab-account-movement-explorer',
    label: 'Account Movement Explorer',
    url: '/accounting/accounting-reports?report=explorer-account-movement',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-reports',
    breadcrumbs: ['Accounting', 'Accounting Reports', 'Account Movement Explorer'],
    icon: 'solar:magnifer-zoom-in-broken',
    searchTerms: 'account movement explorer drill down balance journal lines voucher ledger detail'
  },
  {
    key: 'tab-report-general-ledger',
    label: 'General Ledger Report',
    url: '/accounting/accounting-reports?report=general-ledger',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-reports',
    breadcrumbs: ['Accounting', 'Accounting Reports', 'General Ledger'],
    icon: 'solar:document-text-broken',
    searchTerms: 'general ledger report gl transactions debit credit balance account ledger journal'
  },
  {
    key: 'tab-report-trial-balance',
    label: 'Trial Balance Report',
    url: '/accounting/accounting-reports?report=trial-balance',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-reports',
    breadcrumbs: ['Accounting', 'Accounting Reports', 'Trial Balance'],
    icon: 'solar:chart-square-broken',
    searchTerms: 'trial balance report tb debit credit net balance accounting summary'
  },
  {
    key: 'tab-report-balance-sheet',
    label: 'Balance Sheet Report',
    url: '/accounting/accounting-reports?report=balance-sheet',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-reports',
    breadcrumbs: ['Accounting', 'Accounting Reports', 'Balance Sheet'],
    icon: 'solar:chart-2-broken',
    searchTerms: 'balance sheet assets liabilities equity financial position statement'
  },
  {
    key: 'tab-report-pnl',
    label: 'Profit & Loss Statement (P&L)',
    url: '/accounting/accounting-reports?report=profit-and-loss',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-reports',
    breadcrumbs: ['Accounting', 'Accounting Reports', 'Profit & Loss'],
    icon: 'solar:graph-up-broken',
    searchTerms: 'profit and loss income statement pnl revenue expenses net profit margin'
  },
  {
    key: 'tab-report-cash-flow',
    label: 'Cash Flow Statement',
    url: '/accounting/accounting-reports?report=cash-flow',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-reports',
    breadcrumbs: ['Accounting', 'Accounting Reports', 'Cash Flow'],
    icon: 'solar:dollar-broken',
    searchTerms: 'cash flow statement operating investing financing net cash inflows outflows'
  },
  {
    key: 'tab-report-ap-aging',
    label: 'Accounts Payable (AP) Aging',
    url: '/accounting/accounting-reports?report=ap-aging',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-reports',
    breadcrumbs: ['Accounting', 'Accounting Reports', 'AP Aging'],
    icon: 'solar:clock-square-broken',
    searchTerms: 'accounts payable ap aging vendor bills outstanding due 30 60 90 days overdue'
  },
  {
    key: 'tab-report-vendor-statement',
    label: 'Vendor Statement',
    url: '/accounting/accounting-reports?report=vendor-statement',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-reports',
    breadcrumbs: ['Accounting', 'Accounting Reports', 'Vendor Statement'],
    icon: 'solar:bill-broken',
    searchTerms: 'vendor statement supplier statement invoices bills payments balance due'
  },

  // ====================================================
  // ---------- INVENTORY MANAGEMENT MODULE TABS ----------
  // ====================================================

  // GL Reconciliation Tabs
  {
    key: 'tab-inv-gl-live',
    label: 'Live Position (Inventory GL)',
    url: '/inventory-management/gl-reconciliation?tab=preview',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'inventory-gl-reconciliation',
    breadcrumbs: ['Inventory Management', 'GL Reconciliation', 'Live Position'],
    icon: 'solar:chart-square-broken',
    searchTerms: 'live position inventory gl reconciliation subledger variance warehouse valuation'
  },
  {
    key: 'tab-inv-gl-batches',
    label: 'Reconciliation Batches',
    url: '/inventory-management/gl-reconciliation?tab=reconciliations',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'inventory-gl-reconciliation',
    breadcrumbs: ['Inventory Management', 'GL Reconciliation', 'Reconciliations'],
    icon: 'solar:clipboard-check-broken',
    searchTerms: 'reconciliation batches inventory gl reconciliations history discrepancy'
  },
  {
    key: 'tab-inv-gl-control-accounts',
    label: 'Control Accounts (Inventory)',
    url: '/inventory-management/gl-reconciliation?tab=control-accounts',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'inventory-gl-reconciliation',
    breadcrumbs: ['Inventory Management', 'GL Reconciliation', 'Control Accounts'],
    icon: 'solar:wallet-money-broken',
    searchTerms: 'control accounts inventory gl mapping valuation gr-ir variance accounts'
  },

  // Stock Management Tabs
  {
    key: 'tab-stock-balance',
    label: 'Warehouse Stock Balance',
    url: '/inventory-management/stock-management?tab=balance',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'stock-management',
    breadcrumbs: ['Inventory Management', 'Stock Management', 'Warehouse Stock Balance'],
    icon: 'solar:box-minimalistic-broken',
    searchTerms: 'warehouse stock balance inventory quantity on hand available reserved allocated'
  },
  {
    key: 'tab-stock-ledger',
    label: 'Stock Ledger (Inventory)',
    url: '/inventory-management/stock-management?tab=ledger',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'stock-management',
    breadcrumbs: ['Inventory Management', 'Stock Management', 'Stock Ledger'],
    icon: 'solar:clipboard-list-broken',
    searchTerms: 'stock ledger movement history in out transfer adjustment grn issue balance'
  },
  {
    key: 'tab-stock-analytics',
    label: 'Stock Analytics & Valuation',
    url: '/inventory-management/stock-management?tab=analytics',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'stock-management',
    breadcrumbs: ['Inventory Management', 'Stock Management', 'Stock Analytics'],
    icon: 'solar:pie-chart-broken',
    searchTerms: 'stock analytics valuation aging abc classification fast moving slow moving'
  },

  // Stock Adjustment Tabs
  {
    key: 'tab-stock-adjustment-records',
    label: 'Stock Adjustments',
    url: '/inventory-management/stock-adjustment?tab=adjustment',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'stock-adjustment',
    breadcrumbs: ['Inventory Management', 'Stock Adjustment', 'Stock Adjustments'],
    icon: 'solar:refresh-circle-broken',
    searchTerms: 'stock adjustments variance write off write in loss damage correction'
  },
  {
    key: 'tab-physical-count',
    label: 'Physical Count (Stock Audit)',
    url: '/inventory-management/stock-adjustment?tab=physical-count',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'stock-adjustment',
    breadcrumbs: ['Inventory Management', 'Stock Adjustment', 'Physical Count'],
    icon: 'solar:clipboard-check-broken',
    searchTerms: 'physical count stock audit cycle count verification warehouse inventory tally'
  },

  // QC Inspection Tabs
  {
    key: 'tab-qc-inspection-list',
    label: 'QC Inspection List',
    url: '/inventory-management/qc-inspection?tab=qc',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'qc-inspection',
    breadcrumbs: ['Inventory Management', 'Quality Control', 'QC Inspection'],
    icon: 'solar:checklist-broken',
    searchTerms: 'qc inspection quality control inspect passed rejected grn materials received'
  },
  {
    key: 'tab-debit-note',
    label: 'Debit Notes (QC Rejections)',
    url: '/inventory-management/qc-inspection?tab=debit-note',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'qc-inspection',
    breadcrumbs: ['Inventory Management', 'Quality Control', 'Debit Note'],
    icon: 'solar:document-text-broken',
    searchTerms: 'debit note supplier return rejected goods damage vendor debit memo'
  },

  // Inventory Explorers
  {
    key: 'tab-exp-stock-ledger',
    label: 'Stock Ledger Explorer',
    url: '/inventory-management/inventory-reports?report=explorer-ledger',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'inventory-reports',
    breadcrumbs: ['Inventory Management', 'Inventory Reports', 'Stock Ledger Explorer'],
    icon: 'solar:magnifer-zoom-in-broken',
    searchTerms: 'stock ledger explorer interactive movement running balance items warehouses'
  },
  {
    key: 'tab-exp-valuation',
    label: 'Valuation Explorer',
    url: '/inventory-management/inventory-reports?report=explorer-valuation',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'inventory-reports',
    breadcrumbs: ['Inventory Management', 'Inventory Reports', 'Valuation Explorer'],
    icon: 'solar:chart-square-broken',
    searchTerms: 'valuation explorer on hand stock value rollups category warehouse'
  },
  {
    key: 'tab-exp-gl-recon',
    label: 'GL Reconciliation Explorer',
    url: '/inventory-management/inventory-reports?report=explorer-gl-recon',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'inventory-reports',
    breadcrumbs: ['Inventory Management', 'Inventory Reports', 'GL Reconciliation Explorer'],
    icon: 'solar:wallet-money-broken',
    searchTerms: 'gl reconciliation explorer subledger general ledger variance'
  },

  // ====================================================
  // ---------- PLANNING & FORECASTING MODULE TABS ------
  // ====================================================

  // Structure / Portfolios & Programs Tabs
  {
    key: 'tab-structure-hierarchy',
    label: 'Portfolio Hierarchy',
    url: '/planning-forecasting/structure?tab=hierarchy',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'planning-portfolio',
    breadcrumbs: ['Planning & Forecasting', 'Portfolios & Programs', 'Hierarchy'],
    icon: 'solar:siderbar-broken',
    searchTerms: 'portfolio hierarchy programs structure tree organization projects'
  },
  {
    key: 'tab-structure-goals',
    label: 'Strategic Goals',
    url: '/planning-forecasting/structure?tab=goals',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'planning-portfolio',
    breadcrumbs: ['Planning & Forecasting', 'Portfolios & Programs', 'Strategic Goals'],
    icon: 'solar:target-broken',
    searchTerms: 'strategic goals objectives portfolio targets milestones kpi'
  },
  {
    key: 'tab-structure-bu',
    label: 'Portfolio Business Units',
    url: '/planning-forecasting/structure?tab=business-units',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'planning-portfolio',
    breadcrumbs: ['Planning & Forecasting', 'Portfolios & Programs', 'Business Units'],
    icon: 'solar:buildings-3-broken',
    searchTerms: 'portfolio business units bu division corporate entities structure'
  },
  {
    key: 'tab-structure-categories',
    label: 'Portfolio Categories',
    url: '/planning-forecasting/structure?tab=categories',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'planning-portfolio',
    breadcrumbs: ['Planning & Forecasting', 'Portfolios & Programs', 'Categories'],
    icon: 'solar:widget-broken',
    searchTerms: 'portfolio categories project classification grouping tags sectors'
  },
  {
    key: 'tab-structure-templates',
    label: 'Portfolio Templates',
    url: '/planning-forecasting/structure?tab=templates',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'planning-portfolio',
    breadcrumbs: ['Planning & Forecasting', 'Portfolios & Programs', 'Templates'],
    icon: 'solar:copy-broken',
    searchTerms: 'portfolio templates project blueprints wbs standard plans'
  },

  // Construction & WIP Tabs
  {
    key: 'tab-construction-contracts',
    label: 'Construction Contracts',
    url: '/planning-forecasting/construction?tab=contracts',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Contracts'],
    icon: 'solar:document-broken',
    searchTerms: 'construction contracts client agreements contract value clauses terms'
  },
  {
    key: 'tab-construction-measurements',
    label: 'Construction Measurements',
    url: '/planning-forecasting/construction?tab=measurements',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Measurements'],
    icon: 'solar:ruler-pen-broken',
    searchTerms: 'construction measurements site survey quantity executed boq verification'
  },
  {
    key: 'tab-construction-billing',
    label: 'Construction Billing (IPC / RA)',
    url: '/planning-forecasting/construction?tab=billing',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Billing'],
    icon: 'solar:bill-list-broken',
    searchTerms: 'construction billing ipc ra interim payment certificate running accounts revrec vouchers'
  },
  {
    key: 'tab-construction-billing-ipc',
    label: 'Billing IPC',
    url: '/planning-forecasting/construction?tab=billing&sub_tab=ipc',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Billing', 'IPC'],
    icon: 'solar:bill-list-broken',
    searchTerms: 'billing ipc interim payment certificate construction billing invoices claim'
  },
  {
    key: 'tab-construction-billing-ra',
    label: 'Billing RA',
    url: '/planning-forecasting/construction?tab=billing&sub_tab=ra',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Billing', 'RA'],
    icon: 'solar:bill-check-broken',
    searchTerms: 'billing ra running accounts bills contractor progress claim'
  },
  {
    key: 'tab-construction-billing-revrec',
    label: 'Billing Revenue Recognition',
    url: '/planning-forecasting/construction?tab=billing&sub_tab=revrec',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Billing', 'RevRec'],
    icon: 'solar:graph-up-broken',
    searchTerms: 'revenue recognition revrec construction percentage completion earned revenue'
  },
  {
    key: 'tab-construction-billing-vouchers',
    label: 'Construction Vouchers',
    url: '/planning-forecasting/construction?tab=billing&sub_tab=vouchers',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Billing', 'Vouchers'],
    icon: 'solar:document-text-broken',
    searchTerms: 'construction vouchers accounting journal billing post vouchers'
  },
  {
    key: 'tab-construction-vo',
    label: 'Variation Orders (VO)',
    url: '/planning-forecasting/construction?tab=vo',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Variations'],
    icon: 'solar:diagram-up-broken',
    searchTerms: 'variation orders vo scope change addendum cost adjustment'
  },
  {
    key: 'tab-construction-subcontracts',
    label: 'Subcontracts',
    url: '/planning-forecasting/construction?tab=subcontracts',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Subcontracts'],
    icon: 'solar:users-group-rounded-broken',
    searchTerms: 'subcontracts packages work orders material reconciliation subcontractors'
  },
  {
    key: 'tab-construction-subcontract-packages',
    label: 'Subcontract Packages',
    url: '/planning-forecasting/construction?tab=subcontracts&sub_tab=packages',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Subcontracts', 'Packages'],
    icon: 'solar:box-minimalistic-broken',
    searchTerms: 'subcontract packages work packages trade packages scope awarding'
  },
  {
    key: 'tab-construction-subcontract-work-orders',
    label: 'Subcontract Work Orders',
    url: '/planning-forecasting/construction?tab=subcontracts&sub_tab=work-orders',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Subcontracts', 'Work Orders'],
    icon: 'solar:clipboard-check-broken',
    searchTerms: 'subcontract work orders wo contractor tasks assigned agreements'
  },
  {
    key: 'tab-construction-subcontract-materials',
    label: 'Subcontract Materials Reconciliation',
    url: '/planning-forecasting/construction?tab=subcontracts&sub_tab=material',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Subcontracts', 'Materials'],
    icon: 'solar:refresh-circle-broken',
    searchTerms: 'subcontract material reconciliation issued consumed wastage balance'
  },
  {
    key: 'tab-construction-site',
    label: 'Site Execution (DPR & Equipment)',
    url: '/planning-forecasting/construction?tab=site',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Site Execution'],
    icon: 'solar:buildings-2-broken',
    searchTerms: 'site execution dpr daily progress report equipment site reconciliation norms'
  },
  {
    key: 'tab-construction-site-dpr',
    label: 'Site Daily Progress (DPR)',
    url: '/planning-forecasting/construction?tab=site&sub_tab=dpr',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Site Execution', 'Daily Progress'],
    icon: 'solar:calendar-date-broken',
    searchTerms: 'dpr daily progress report site activity work logs manpower weather'
  },
  {
    key: 'tab-construction-site-equipment',
    label: 'Site Equipment & Heavy Machinery',
    url: '/planning-forecasting/construction?tab=site&sub_tab=equipment',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Site Execution', 'Equipment'],
    icon: 'solar:treadmill-round-broken',
    searchTerms: 'site equipment heavy machinery crane excavator fuel hours deployed'
  },
  {
    key: 'tab-construction-site-recon',
    label: 'Site Material Reconciliation',
    url: '/planning-forecasting/construction?tab=site&sub_tab=reconciliation',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Site Execution', 'Reconciliation'],
    icon: 'solar:refresh-square-broken',
    searchTerms: 'site material reconciliation consumption cement steel aggregate loss'
  },
  {
    key: 'tab-construction-wip',
    label: 'Work in Progress (WIP)',
    url: '/planning-forecasting/construction?tab=wip',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'WIP'],
    icon: 'solar:wallet-money-broken',
    searchTerms: 'work in progress wip cost ledger wip relief wip report construction accounting'
  },
  {
    key: 'tab-construction-wip-ledger',
    label: 'WIP Cost Ledger',
    url: '/planning-forecasting/construction?tab=wip&sub_tab=ledger',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'WIP', 'Ledger'],
    icon: 'solar:clipboard-list-broken',
    searchTerms: 'wip cost ledger work in progress direct costs materials labor overheads'
  },
  {
    key: 'tab-construction-wip-relief',
    label: 'WIP Relief Calculation',
    url: '/planning-forecasting/construction?tab=wip&sub_tab=relief',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'WIP', 'Relief'],
    icon: 'solar:calculator-broken',
    searchTerms: 'wip relief cogs recognition transfer cost of goods sold completion'
  },
  {
    key: 'tab-construction-wip-report',
    label: 'WIP Summary Report',
    url: '/planning-forecasting/construction?tab=wip&sub_tab=report',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'WIP', 'Report'],
    icon: 'solar:document-text-broken',
    searchTerms: 'wip report summary accumulated wip billings cost variance margin'
  },

  // Resource Pool Tabs
  {
    key: 'tab-resources-list',
    label: 'Resource Pool List',
    url: '/planning-forecasting/resources?tab=resources',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'resource-planning',
    breadcrumbs: ['Planning & Forecasting', 'Resource Pool', 'Resources'],
    icon: 'solar:users-group-rounded-broken',
    searchTerms: 'resource pool resources personnel staff manpower capacity rate'
  },
  {
    key: 'tab-resources-teams',
    label: 'Resource Teams',
    url: '/planning-forecasting/resources?tab=teams',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'resource-planning',
    breadcrumbs: ['Planning & Forecasting', 'Resource Pool', 'Teams'],
    icon: 'solar:users-group-two-rounded-broken',
    searchTerms: 'resource teams crews squads department teams leads members'
  },
  {
    key: 'tab-resources-skills',
    label: 'Resource Skills & Competencies',
    url: '/planning-forecasting/resources?tab=skills',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'resource-planning',
    breadcrumbs: ['Planning & Forecasting', 'Resource Pool', 'Skills'],
    icon: 'solar:medal-star-broken',
    searchTerms: 'resource skills certifications competencies trades capabilities'
  },
  {
    key: 'tab-resources-allocation',
    label: 'Resource Allocation',
    url: '/planning-forecasting/resources?tab=allocation',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'resource-planning',
    breadcrumbs: ['Planning & Forecasting', 'Resource Pool', 'Allocation'],
    icon: 'solar:fire-broken',
    searchTerms: 'resource allocation assignments project workload utilization schedule'
  },
  {
    key: 'tab-resources-optimiser',
    label: 'Resource Optimiser',
    url: '/planning-forecasting/resources?tab=optimiser',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'resource-planning',
    breadcrumbs: ['Planning & Forecasting', 'Resource Pool', 'Optimiser'],
    icon: 'solar:magic-stick-3-broken',
    searchTerms: 'resource optimiser leveling conflict resolution capacity planning ai allocation'
  },

  // Dashboards & Reports (Analytics) Tabs
  {
    key: 'tab-pf-cockpits',
    label: 'Portfolio Cockpits',
    url: '/planning-forecasting/analytics?tab=cockpits',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'pf-reports',
    breadcrumbs: ['Planning & Forecasting', 'Dashboards & Reports', 'Cockpits'],
    icon: 'solar:chart-square-broken',
    searchTerms: 'portfolio cockpits project health progress evm budget burn'
  },
  {
    key: 'tab-pf-reports',
    label: 'Planning Analytical Reports',
    url: '/planning-forecasting/analytics?tab=reports',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'pf-reports',
    breadcrumbs: ['Planning & Forecasting', 'Dashboards & Reports', 'Reports'],
    icon: 'solar:document-text-broken',
    searchTerms: 'planning analytical reports project statements variance forecast'
  },
  {
    key: 'tab-pf-ai',
    label: 'AI Project Insights',
    url: '/planning-forecasting/analytics?tab=ai',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'pf-reports',
    breadcrumbs: ['Planning & Forecasting', 'Dashboards & Reports', 'AI Insights'],
    icon: 'solar:magic-stick-3-broken',
    searchTerms: 'ai insights project intelligence anomaly detection schedule slip forecast'
  },

  // ====================================================
  // ---------- ATTENDANCE MODULE TABS ------------------
  // ====================================================
  {
    key: 'tab-overtime-type',
    label: 'Overtime Types Setup',
    url: '/attendance/overtime?tab=overtime-type',
    module: 'Attendance',
    moduleKey: 'attendance',
    parentKey: 'overtime',
    breadcrumbs: ['Attendance', 'Overtime', 'Overtime Type'],
    icon: 'solar:settings-broken',
    searchTerms: 'overtime type overtime rate multiplier holiday weekend overtime'
  },
  {
    key: 'tab-overtime-record',
    label: 'Overtime Records',
    url: '/attendance/overtime?tab=overtime-record',
    module: 'Attendance',
    moduleKey: 'attendance',
    parentKey: 'overtime',
    breadcrumbs: ['Attendance', 'Overtime', 'Overtime Record'],
    icon: 'solar:clock-square-broken',
    searchTerms: 'overtime record employee overtime hours approved ot daily entries'
  },
  {
    key: 'tab-company-holiday',
    label: 'Company Holidays',
    url: '/attendance/holiday?tab=company-holiday',
    module: 'Attendance',
    moduleKey: 'attendance',
    parentKey: 'holiday',
    breadcrumbs: ['Attendance', 'Holiday', 'Company Holiday'],
    icon: 'solar:calendar-broken',
    searchTerms: 'company holiday public holidays calendar off days festival holiday'
  },
  {
    key: 'tab-employee-specific-holiday',
    label: 'Employee Specific Holidays',
    url: '/attendance/holiday?tab=employee-specific-holiday',
    module: 'Attendance',
    moduleKey: 'attendance',
    parentKey: 'holiday',
    breadcrumbs: ['Attendance', 'Holiday', 'Employee Specific Holiday'],
    icon: 'solar:user-broken',
    searchTerms: 'employee specific holiday individual off days custom holiday'
  },
  {
    key: 'tab-regularization-pending',
    label: 'Pending Regularization Requests',
    url: '/attendance/my-regularization-request?tab=pending',
    module: 'Attendance',
    moduleKey: 'attendance',
    parentKey: 'attendance-regularization-request',
    breadcrumbs: ['Attendance', 'My Regularization Request', 'Pending Requests'],
    icon: 'solar:clock-circle-broken',
    searchTerms: 'pending regularization requests punch miss checkin checkout correction'
  },
  {
    key: 'tab-regularization-history',
    label: 'Regularization Request History',
    url: '/attendance/my-regularization-request?tab=history',
    module: 'Attendance',
    moduleKey: 'attendance',
    parentKey: 'attendance-regularization-request',
    breadcrumbs: ['Attendance', 'My Regularization Request', 'History'],
    icon: 'solar:history-broken',
    searchTerms: 'regularization history past regularization approved rejected attendance fix'
  },
  {
    key: 'tab-regularization-create',
    label: 'Create Regularization Request',
    url: '/attendance/my-regularization-request?tab=create',
    module: 'Attendance',
    moduleKey: 'attendance',
    parentKey: 'attendance-regularization-request',
    breadcrumbs: ['Attendance', 'My Regularization Request', 'New Request'],
    icon: 'solar:add-circle-broken',
    searchTerms: 'new regularization request apply submit miss punch attendance adjustment'
  },

  // ====================================================
  // ---------- LEAVE MANAGEMENT MODULE TABS ------------
  // ====================================================
  {
    key: 'tab-approval-workflow',
    label: 'Approval Workflow Configuration',
    url: '/leave-management/leave-policy',
    module: 'Leave Management',
    moduleKey: 'leave-management',
    parentKey: 'leave-policy',
    breadcrumbs: ['Leave Management', 'Leave Policy', 'Approval Workflow'],
    icon: 'ri:git-commit-line',
    searchTerms: 'leave policy approval workflow signatory config hierarchy steps rules approvers'
  },
  {
    key: 'tab-leave-types',
    label: 'Leave Types & Entitlements',
    url: '/leave-management/leave-policy',
    module: 'Leave Management',
    moduleKey: 'leave-management',
    parentKey: 'leave-policy',
    breadcrumbs: ['Leave Management', 'Leave Policy', 'Leave Types'],
    icon: 'ri:calendar-event-line',
    searchTerms: 'leave types quota casual medical annual earn maternity entitlements balance'
  },
  {
    key: 'tab-leave-requests-list',
    label: 'My Leave Requests',
    url: '/leave-management/my-leave-requests?tab=requests',
    module: 'Leave Management',
    moduleKey: 'leave-management',
    parentKey: 'my-leave-requests',
    breadcrumbs: ['Leave Management', 'My Leave Requests', 'Leave Requests'],
    icon: 'solar:calendar-broken',
    searchTerms: 'my leave requests apply casual sick annual leave vacation approved pending'
  },
  {
    key: 'tab-leave-balance-detail',
    label: 'Leave Balance Details',
    url: '/leave-management/my-leave-requests?tab=balance',
    module: 'Leave Management',
    moduleKey: 'leave-management',
    parentKey: 'my-leave-requests',
    breadcrumbs: ['Leave Management', 'My Leave Requests', 'Leave Balance'],
    icon: 'solar:pie-chart-2-broken',
    searchTerms: 'leave balance details quota remaining used accrued entitlements'
  },

  // ====================================================
  // ---------- PAYROLL MODULE TABS ---------------------
  // ====================================================
  {
    key: 'tab-payroll-general-settings',
    label: 'General Payroll Settings',
    url: '/payroll/payroll-settings?tab=general',
    module: 'Payroll',
    moduleKey: 'payroll',
    parentKey: 'payroll-settings',
    breadcrumbs: ['Payroll', 'Payroll Settings', 'General'],
    icon: 'solar:settings-broken',
    searchTerms: 'general payroll settings frequency pay period tax overtime late penalty'
  },
  {
    key: 'tab-attendance-pay-rules',
    label: 'Attendance Pay Rules',
    url: '/payroll/payroll-settings?tab=attendance-rules',
    module: 'Payroll',
    moduleKey: 'payroll',
    parentKey: 'payroll-settings',
    breadcrumbs: ['Payroll', 'Payroll Settings', 'Attendance Pay Rules'],
    icon: 'solar:calendar-mark-broken',
    searchTerms: 'attendance pay rules wage valuation day rate present absent deduction formula'
  },
  {
    key: 'tab-tax-summary',
    label: 'Tax Summary',
    url: '/payroll/tax-management?tab=tax-summary',
    module: 'Payroll',
    moduleKey: 'payroll',
    parentKey: 'tax-management',
    breadcrumbs: ['Payroll', 'Tax Management', 'Tax Summary'],
    icon: 'solar:pie-chart-broken',
    searchTerms: 'tax summary income tax taxable amount withholding slab overview'
  },
  {
    key: 'tab-tax-brackets',
    label: 'Tax Brackets & Slabs',
    url: '/payroll/tax-management?tab=tax-brackets',
    module: 'Payroll',
    moduleKey: 'payroll',
    parentKey: 'tax-management',
    breadcrumbs: ['Payroll', 'Tax Management', 'Tax Brackets'],
    icon: 'solar:list-broken',
    searchTerms: 'tax brackets slabs percentage tax rates income tax slab thresholds'
  },
  {
    key: 'tab-manual-tax',
    label: 'Manual Tax Adjustments',
    url: '/payroll/tax-management?tab=manual-tax',
    module: 'Payroll',
    moduleKey: 'payroll',
    parentKey: 'tax-management',
    breadcrumbs: ['Payroll', 'Tax Management', 'Manual Tax'],
    icon: 'solar:banknote-broken',
    searchTerms: 'manual tax adjustments custom tax deduction override employee tax'
  },

  // ====================================================
  // ---------- SALARY & APPRAISAL MODULE TABS ----------
  // ====================================================
  {
    key: 'tab-salary-structures',
    label: 'Salary Structures',
    url: '/salary/salary-structures',
    module: 'Salary',
    moduleKey: 'salary',
    parentKey: 'salary-structures',
    breadcrumbs: ['Salary', 'Salary Structures'],
    icon: 'solar:bill-list-broken',
    searchTerms: 'salary structures base salary compensation allowances deductions payroll grade'
  },
  {
    key: 'tab-salary-allowance-type',
    label: 'Salary Allowance Types',
    url: '/salary/salary-allowance-type',
    module: 'Salary',
    moduleKey: 'salary',
    parentKey: 'salary-allowance-type',
    breadcrumbs: ['Salary', 'Salary Allowance Types'],
    icon: 'ri:money-dollar-circle-line',
    searchTerms: 'salary allowance type house rent medical conveyance festival bonus allowances'
  },
  {
    key: 'tab-salary-deduction-type',
    label: 'Salary Deduction Types',
    url: '/salary/salary-deduction-type',
    module: 'Salary',
    moduleKey: 'salary',
    parentKey: 'salary-deduction-type',
    breadcrumbs: ['Salary', 'Salary Deduction Types'],
    icon: 'ri:money-cny-circle-line',
    searchTerms: 'salary deduction type tax provident fund pf loan advance deductions'
  },

  {
    key: 'tab-hr-appraisal-requests',
    label: 'Employee Appraisal Requests',
    url: '/salary-appraisal/hr-salary-appraisal?tab=requests',
    module: 'Salary Appraisal',
    moduleKey: 'salary-appraisal',
    parentKey: 'hr-salary-appraisal',
    breadcrumbs: ['Salary Appraisal', 'HR Salary Appraisal', 'Requests'],
    icon: 'solar:user-speak-broken',
    searchTerms: 'employee appraisal requests salary increment recommendations submissions'
  },
  {
    key: 'tab-hr-appraisals-review',
    label: 'Salary Appraisals Review',
    url: '/salary-appraisal/hr-salary-appraisal?tab=appraisals',
    module: 'Salary Appraisal',
    moduleKey: 'salary-appraisal',
    parentKey: 'hr-salary-appraisal',
    breadcrumbs: ['Salary Appraisal', 'HR Salary Appraisal', 'Appraisals'],
    icon: 'solar:checklist-broken',
    searchTerms: 'salary appraisals review evaluate promotion increment percentage rating'
  },
  {
    key: 'tab-my-increment-requests',
    label: 'My Increment Requests',
    url: '/salary-appraisal/employee-salary-increment-request?tab=requests',
    module: 'Salary Appraisal',
    moduleKey: 'salary-appraisal',
    parentKey: 'employee-salary-increment-request',
    breadcrumbs: ['Salary Appraisal', 'Increment Request', 'My Requests'],
    icon: 'solar:hand-stars-broken',
    searchTerms: 'my increment requests apply salary raise review self appraisal'
  },

  // ====================================================
  // ---------- LOAN & ADVANCE MODULE TABS --------------
  // ====================================================
  {
    key: 'tab-loan-installment-calc',
    label: 'Installment Calculator',
    url: '/loan/loan-calculator?tab=installment',
    module: 'Loan',
    moduleKey: 'loan',
    parentKey: 'loan-calculator',
    breadcrumbs: ['Loan', 'Loan Calculator', 'Installment Calculator'],
    icon: 'solar:calculator-broken',
    searchTerms: 'loan installment calculator emi interest rate monthly payment tenure principal'
  },
  {
    key: 'tab-loan-amortization-schedule',
    label: 'Loan Amortization Schedule',
    url: '/loan/loan-calculator?tab=schedule',
    module: 'Loan',
    moduleKey: 'loan',
    parentKey: 'loan-calculator',
    breadcrumbs: ['Loan', 'Loan Calculator', 'Amortization Schedule'],
    icon: 'solar:calendar-broken',
    searchTerms: 'amortization schedule loan repayment breakdown principal interest balance'
  },
  {
    key: 'tab-loan-eligibility',
    label: 'Loan Eligibility Check',
    url: '/loan/loan-calculator?tab=eligibility',
    module: 'Loan',
    moduleKey: 'loan',
    parentKey: 'loan-calculator',
    breadcrumbs: ['Loan', 'Loan Calculator', 'Eligibility Check'],
    icon: 'solar:user-check-broken',
    searchTerms: 'loan eligibility check borrow ceiling credit limit salary multiple'
  },
  {
    key: 'tab-loan-settlement',
    label: 'Loan Early Settlement Calculator',
    url: '/loan/loan-calculator?tab=settlement',
    module: 'Loan',
    moduleKey: 'loan',
    parentKey: 'loan-calculator',
    breadcrumbs: ['Loan', 'Loan Calculator', 'Early Settlement'],
    icon: 'solar:banknote-2-broken',
    searchTerms: 'loan early settlement payoff rebate prepayment outstanding balance'
  },
  {
    key: 'tab-my-active-loans',
    label: 'My Active Loans',
    url: '/loan/my-loans?tab=active',
    module: 'Loan',
    moduleKey: 'loan',
    parentKey: 'my-loans',
    breadcrumbs: ['Loan', 'My Loans', 'Active Loans'],
    icon: 'solar:wallet-money-broken',
    searchTerms: 'my active loans outstanding balance remaining installments monthly deduction'
  },
  {
    key: 'tab-my-pending-loans',
    label: 'Loan Applications Awaiting Approval',
    url: '/loan/my-loans?tab=pending',
    module: 'Loan',
    moduleKey: 'loan',
    parentKey: 'my-loans',
    breadcrumbs: ['Loan', 'My Loans', 'Awaiting Approval'],
    icon: 'solar:clock-circle-broken',
    searchTerms: 'loan applications awaiting approval pending review submitted loan request'
  },
  {
    key: 'tab-my-past-loans',
    label: 'Closed & Settled Loans',
    url: '/loan/my-loans?tab=past',
    module: 'Loan',
    moduleKey: 'loan',
    parentKey: 'my-loans',
    breadcrumbs: ['Loan', 'My Loans', 'Closed Loans'],
    icon: 'solar:check-circle-broken',
    searchTerms: 'closed loans settled loans completed loans loan history past records'
  },
  {
    key: 'tab-my-active-advances',
    label: 'My Active Salary Advances',
    url: '/salary/my-advances?tab=active',
    module: 'Salary Advance',
    moduleKey: 'salary-advance',
    parentKey: 'my-advances',
    breadcrumbs: ['Salary Advance', 'My Advances', 'Active Advances'],
    icon: 'solar:wallet-money-broken',
    searchTerms: 'my active salary advances current recovery schedule deduction balance'
  },
  {
    key: 'tab-my-pending-advances',
    label: 'Salary Advances Awaiting Approval',
    url: '/salary/my-advances?tab=pending',
    module: 'Salary Advance',
    moduleKey: 'salary-advance',
    parentKey: 'my-advances',
    breadcrumbs: ['Salary Advance', 'My Advances', 'Awaiting Approval'],
    icon: 'solar:clock-circle-broken',
    searchTerms: 'advance applications awaiting approval pending advance advance request'
  },
  {
    key: 'tab-my-past-advances',
    label: 'Settled Advance History',
    url: '/salary/my-advances?tab=past',
    module: 'Salary Advance',
    moduleKey: 'salary-advance',
    parentKey: 'my-advances',
    breadcrumbs: ['Salary Advance', 'My Advances', 'Settled Advances'],
    icon: 'solar:check-circle-broken',
    searchTerms: 'settled advances advance history recovered advances past salary advance'
  },

  // ====================================================
  // ---------- EMPLOYEE MODULE TABS --------------------
  // ====================================================


  // ====================================================
  // ---------- BUSINESS & COMPANY MODULE TABS ----------
  // ====================================================
  {
    key: 'tab-employee-id-basic',
    label: 'Employee ID Basic Settings',
    url: '/business-company/employee-id-settings?tab=basic',
    module: 'Business & Company',
    moduleKey: 'business-company',
    parentKey: 'employee-id-settings',
    breadcrumbs: ['Business & Company', 'Employee Id Settings', 'Basic'],
    icon: 'solar:settings-broken',
    searchTerms: 'employee id settings basic id generation format auto counter sequence'
  },
  {
    key: 'tab-employee-id-prefixes',
    label: 'Employee ID Prefix Rules',
    url: '/business-company/employee-id-settings?tab=prefixes',
    module: 'Business & Company',
    moduleKey: 'business-company',
    parentKey: 'employee-id-settings',
    breadcrumbs: ['Business & Company', 'Employee Id Settings', 'Prefixes'],
    icon: 'solar:tag-broken',
    searchTerms: 'employee id prefixes company prefix department designation id code'
  },
  {
    key: 'tab-employee-id-advanced',
    label: 'Employee ID Advanced Rules',
    url: '/business-company/employee-id-settings?tab=advanced',
    module: 'Business & Company',
    moduleKey: 'business-company',
    parentKey: 'employee-id-settings',
    breadcrumbs: ['Business & Company', 'Employee Id Settings', 'Advanced Rules'],
    icon: 'solar:code-broken',
    searchTerms: 'employee id advanced rules regex padding custom pattern id format'
  },

  // ====================================================
  // ---------- SYSTEM SETTINGS & ACCOUNT TABS ----------
  // ====================================================
  {
    key: 'tab-signatory-settings',
    label: 'Signatory & Approval Settings',
    url: '/settings',
    module: 'Settings',
    moduleKey: 'settings',
    parentKey: 'settings',
    breadcrumbs: ['Settings', 'Signatories'],
    icon: 'ri:quill-pen-line',
    searchTerms: 'signatory card signature authority approval workflow designations sign'
  },
  {
    key: 'tab-system-settings',
    label: 'General System & Theme Settings',
    url: '/settings',
    module: 'Settings',
    moduleKey: 'settings',
    parentKey: 'settings',
    breadcrumbs: ['Settings', 'Theme & Appearance'],
    icon: 'ri:settings-4-line',
    searchTerms: 'settings dark mode light appearance theme configuration preferences colors topbar sidebar'
  },
  {
    key: 'tab-user-profile',
    label: 'My User Profile & Security',
    url: '/pages/profile',
    module: 'Account',
    moduleKey: 'settings',
    parentKey: 'settings',
    breadcrumbs: ['Account', 'Profile Details'],
    icon: 'ri:user-settings-line',
    searchTerms: 'profile account password security my details photo employee information email username'
  }
];

// Helper to flatten menu items into a searchable list
const flattenMenuItems = (items, parentBreadcrumb = [], parentIcon = null, topModuleName = null, topModuleKey = null) => {
  let result = [];
  if (!Array.isArray(items)) return result;

  for (const item of items) {
    if (item.isTitle) continue;

    const currentBreadcrumb = [...parentBreadcrumb, item.label];
    const currentIcon = item.icon || parentIcon || 'ri:file-list-3-line';
    const currentModule = topModuleName || item.label;
    const currentModuleKey = topModuleKey || item.key;

    if (item.url && !item.url.includes('/:')) {
      const urlClean = item.url.replace(/[\/\-_?=&]/g, ' ');
      result.push({
        key: item.key || item.url,
        label: item.label,
        url: item.url,
        icon: currentIcon,
        module: currentModule,
        moduleKey: currentModuleKey,
        parentKey: item.parentKey,
        breadcrumbs: currentBreadcrumb,
        searchTerms: `${item.label} ${currentModule} ${currentBreadcrumb.join(' ')} ${urlClean} ${item.key || ''}`.toLowerCase(),
      });
    }

    if (item.children && item.children.length > 0) {
      result = result.concat(
        flattenMenuItems(
          item.children,
          currentBreadcrumb,
          currentIcon,
          currentModule,
          currentModuleKey
        )
      );
    }
  }

  return result;
};

// Highlight matched search query in text
const HighlightText = ({ text, query }) => {
  if (!query || !text) return <span>{text}</span>;

  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escapedQuery})`, 'gi'));

  return (
    <span>
      {parts.map((part, index) =>
        part.toLowerCase() === query.toLowerCase() ? (
          <mark key={index} className="search-highlight">
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </span>
  );
};

const PageSearch = () => {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [navigatingItem, setNavigatingItem] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isMac, setIsMac] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  const [pageVisitCounts, setPageVisitCounts] = useState({});
  const [protectedPermissionsMap, setProtectedPermissionsMap] = useState(DEFAULT_PROTECTED_PERMISSIONS);
  const inputRef = useRef(null);
  const resultsContainerRef = useRef(null);

  // Retrieve user's accessible menu items & permissions
  const menuContext = useMenuPermissionContext();
  const menuSource = (menuContext?.filteredMenuItems && menuContext.filteredMenuItems.length > 0)
    ? menuContext.filteredMenuItems
    : MENU_ITEMS;
  const menuPermissions = menuContext?.menuPermissions || {};

  // Fetch protected permissions mapping from /api/system_manager/common-properties/view-permissions/
  useEffect(() => {
    const fetchProtectedPermissions = async () => {
      try {
        const token = secureTokenManager.getToken('access_token');
        const res = await fetch(`${BaseURL}/api/system_manager/common-properties/view-permissions/`, {
          headers: token ? { 'Authorization': `Bearer ${token}` } : {},
        });
        if (res.ok) {
          const data = await res.json();
          if (data && typeof data === 'object') {
            setProtectedPermissionsMap((prev) => ({ ...prev, ...data }));
          }
        }
      } catch (err) {
        // Fallback to DEFAULT_PROTECTED_PERMISSIONS on error
      }
    };

    fetchProtectedPermissions();
  }, []);

  // Auto-close modal once target page has loaded (pathname changed)
  useEffect(() => {
    if (navigatingItem) {
      setIsOpen(false);
      setQuery('');
      setDebouncedQuery('');
      setIsSearching(false);
      setNavigatingItem(null);
    }
  }, [pathname]);

  // Detect OS for shortcut display (Mac: ⌘K, Windows/Linux: Ctrl+K)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsMac(/(Mac|iPhone|iPod|iPad)/i.test(navigator.userAgent));
      
      // Load recent searches from localStorage
      try {
        const stored = localStorage.getItem('tcl_recent_page_searches');
        if (stored) {
          setRecentSearches(JSON.parse(stored));
        }
      } catch (err) {
        // ignore storage errors
      }

      // Load page visit counts from localStorage (or seed from recent searches)
      try {
        const storedCounts = localStorage.getItem('tcl_page_visit_counts');
        if (storedCounts) {
          setPageVisitCounts(JSON.parse(storedCounts));
        } else {
          // Cold-start seed from recent searches so Quick Jump has initial data immediately
          const storedRecent = localStorage.getItem('tcl_recent_page_searches');
          if (storedRecent) {
            const parsedRecent = JSON.parse(storedRecent);
            if (Array.isArray(parsedRecent) && parsedRecent.length > 0) {
              const seedCounts = {};
              parsedRecent.forEach((item, idx) => {
                if (item?.url) {
                  const canonical = item.url.split('?')[0].replace(/\/$/, '') || '/';
                  seedCounts[canonical] = {
                    count: Math.max(1, parsedRecent.length - idx),
                    lastVisited: Date.now() - idx * 120000,
                  };
                }
              });
              localStorage.setItem('tcl_page_visit_counts', JSON.stringify(seedCounts));
              setPageVisitCounts(seedCounts);
            }
          }
        }
      } catch (err) {
        // ignore storage errors
      }
    }
  }, []);

  // Handle live typing with debounced loading state
  const handleInputChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    if (val.trim()) {
      setIsSearching(true);
    } else {
      setIsSearching(false);
      setDebouncedQuery('');
    }
  };

  // Debounce search calculation and turn off spinner
  useEffect(() => {
    if (!query.trim()) {
      setDebouncedQuery('');
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setIsSearching(false);
    }, 280);

    return () => clearTimeout(timer);
  }, [query]);

  // Synchronous check to guarantee spinner appears on the exact first frame of user input
  const isSearchActive = isSearching || (query.trim().length > 0 && query.trim() !== debouncedQuery.trim());

  // Global Ctrl+K / Cmd+K keyboard listener
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Helper to determine if user has permission to view a protected module/page
  const canViewItem = useCallback((item) => {
    // Superuser has full view permission across all modules
    if (typeof authManager?.isSuperUser === 'function' && authManager.isSuperUser()) {
      return true;
    }

    // If permissions are not loaded yet or empty, trust filteredMenuItems
    if (!menuPermissions || Object.keys(menuPermissions).length === 0) {
      return true;
    }

    const { key, parentKey, moduleKey } = item;

    // 1. If item key is protected, check user permission
    if (key && protectedPermissionsMap[key] !== undefined) {
      if (!menuPermissions[key]) return false;
    }

    // 2. If parent key is protected, check parent permission
    if (parentKey && protectedPermissionsMap[parentKey] !== undefined) {
      if (!menuPermissions[parentKey]) return false;
    }

    // 3. If top module is protected, check module permission
    if (moduleKey && protectedPermissionsMap[moduleKey] !== undefined) {
      if (!menuPermissions[moduleKey]) return false;
    }

    return true;
  }, [menuPermissions, protectedPermissionsMap]);

  // Index all accessible pages with strict permission guarding & deduplication
  const searchablePages = useMemo(() => {
    const flattened = flattenMenuItems(menuSource).filter(canViewItem);
    
    // Add supplementary items if they are permitted and not identical URLs
    const allowedSupplements = QUICK_SUPPLEMENTARY_ITEMS.filter((item) => {
      if (!canViewItem(item)) return false;
      return !flattened.some((f) => f.url === item.url);
    }).map((item) => ({
      ...item,
      searchTerms: `${item.label} ${item.module || ''} ${(item.breadcrumbs || []).join(' ')} ${item.url ? item.url.replace(/[\/\-_?=&]/g, ' ') : ''} ${item.searchTerms || ''}`.toLowerCase(),
    }));

    const combined = [...flattened, ...allowedSupplements];
    const seen = new Set();
    const uniqueList = [];

    for (const item of combined) {
      if (!item || !item.url) continue;
      const dedupeKey = `${(item.label || '').trim().toLowerCase()}:::${(item.url || '').trim().toLowerCase()}`;
      if (!seen.has(dedupeKey)) {
        seen.add(dedupeKey);
        uniqueList.push(item);
      }
    }

    return uniqueList;
  }, [menuSource, canViewItem]);

  // Compute search results with relevance scoring
  const searchResults = useMemo(() => {
    const cleanQuery = debouncedQuery.trim().toLowerCase();
    if (!cleanQuery) return [];

    const terms = cleanQuery.split(/\s+/).filter(Boolean);

    const scored = searchablePages.map((item) => {
      let score = 0;
      const lowerLabel = item.label.toLowerCase();
      const lowerModule = item.module.toLowerCase();
      const lowerBreadcrumbs = item.breadcrumbs.join(' > ').toLowerCase();

      // Exact label match (highest priority)
      if (lowerLabel === cleanQuery) {
        score += 100;
      } else if (lowerLabel.startsWith(cleanQuery)) {
        score += 60;
      } else if (lowerLabel.includes(cleanQuery)) {
        score += 40;
      }

      // Check all terms matching
      let allTermsMatch = true;
      for (const term of terms) {
        if (item.searchTerms.includes(term)) {
          score += 15;
          if (lowerLabel.includes(term)) score += 10;
          if (lowerBreadcrumbs.includes(term)) score += 5;
        } else {
          allTermsMatch = false;
        }
      }

      if (!allTermsMatch) {
        score = 0;
      }

      return { ...item, score };
    });

    return scored
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 20); // Top 20 results
  }, [debouncedQuery, searchablePages]);

  // Group search results by Module for clean section headers
  const groupedResults = useMemo(() => {
    const groups = {};
    searchResults.forEach((item) => {
      const mod = item.module || 'General';
      if (!groups[mod]) {
        groups[mod] = [];
      }
      groups[mod].push(item);
    });
    return groups;
  }, [searchResults]);

  // Helper to match any URL or pathname to an indexed page definition
  const resolvePageFromUrl = useCallback((rawUrl) => {
    if (!rawUrl || !searchablePages.length) return null;
    const pathOnly = rawUrl.split('?')[0].replace(/\/$/, '') || '/';
    
    // 1. Exact URL or pathname match
    const exact = searchablePages.find((p) => p.url === rawUrl || p.url === pathOnly || p.url.replace(/\/$/, '') === pathOnly);
    if (exact) return exact;

    // 2. Prefix match (longest matching URL first)
    const prefixMatches = searchablePages
      .filter((p) => p.url && p.url !== '/' && pathOnly.startsWith(p.url.replace(/\/$/, '')))
      .sort((a, b) => b.url.length - a.url.length);

    return prefixMatches[0] || null;
  }, [searchablePages]);

  // Record page visit frequency & update timestamp for frecency calculation
  const recordPageVisit = useCallback((page) => {
    if (!page || !page.url || typeof window === 'undefined') return;
    try {
      const stored = localStorage.getItem('tcl_page_visit_counts');
      const countsMap = stored ? JSON.parse(stored) : {};
      const canonicalUrl = page.url.split('?')[0].replace(/\/$/, '') || '/';
      const prev = countsMap[canonicalUrl] || { count: 0, lastVisited: 0 };
      
      const updated = {
        ...countsMap,
        [canonicalUrl]: {
          count: (prev.count || 0) + 1,
          lastVisited: Date.now(),
        },
      };

      // Cap stored keys to 100 to prevent unbounded growth
      const entries = Object.entries(updated);
      if (entries.length > 100) {
        entries.sort((a, b) => (b[1].lastVisited || 0) - (a[1].lastVisited || 0));
        const trimmed = Object.fromEntries(entries.slice(0, 100));
        localStorage.setItem('tcl_page_visit_counts', JSON.stringify(trimmed));
        setPageVisitCounts(trimmed);
      } else {
        localStorage.setItem('tcl_page_visit_counts', JSON.stringify(updated));
        setPageVisitCounts(updated);
      }
    } catch (err) {}
  }, []);

  // Frequently used pages ranked by frecency score (visit count weighted by recency)
  const frequentPages = useMemo(() => {
    if (!searchablePages.length) return [];

    const now = Date.now();
    const scoredList = [];
    const seenUrls = new Set();

    // 1. Calculate frecency score for all visited pages in pageVisitCounts
    Object.entries(pageVisitCounts || {}).forEach(([rawUrl, data]) => {
      if (!data || !data.count) return;
      const matched = resolvePageFromUrl(rawUrl);
      if (!matched || !canViewItem(matched)) return;

      const canonicalUrl = matched.url.split('?')[0].replace(/\/$/, '') || '/';
      if (seenUrls.has(canonicalUrl)) return;

      const ageInHours = (now - (data.lastVisited || now)) / (1000 * 60 * 60);
      let recencyMultiplier = 1;
      if (ageInHours <= 24) {
        recencyMultiplier = 3.0; // Last 24 hours: 3x boost
      } else if (ageInHours <= 72) {
        recencyMultiplier = 2.0; // Last 3 days: 2x boost
      } else if (ageInHours <= 168) {
        recencyMultiplier = 1.5; // Last 7 days: 1.5x boost
      } else if (ageInHours > 720) {
        recencyMultiplier = 0.5; // Older than 30 days: 0.5x penalty
      }

      const score = (data.count || 1) * recencyMultiplier;
      seenUrls.add(canonicalUrl);
      scoredList.push({
        ...matched,
        _frecencyScore: score,
        _visitCount: data.count,
      });
    });

    // Sort by frecency score descending
    scoredList.sort((a, b) => b._frecencyScore - a._frecencyScore);

    // 2. Default popular fallback pages to ensure 4 cards are always available
    const defaultPopularKeys = [
      'analytics',
      'hr-analytics',
      'salary-structures',
      'payroll-analytics',
      'project-analytics',
      'employee-list',
      'record-attendance',
      'attendance-settings',
      'leave-policy',
      'leave-application',
      'settings',
    ];

    const fallbackList = [];
    for (const key of defaultPopularKeys) {
      const fallbackItem = searchablePages.find(
        (p) => (p.key === key || p.url.includes(key)) && canViewItem(p)
      );
      if (fallbackItem) {
        const canonical = fallbackItem.url.split('?')[0].replace(/\/$/, '') || '/';
        if (!seenUrls.has(canonical)) {
          seenUrls.add(canonical);
          fallbackList.push(fallbackItem);
        }
      }
    }

    // Merge ranked frequent pages and fallbacks, showing top 4
    return [...scoredList, ...fallbackList].slice(0, 4);
  }, [searchablePages, pageVisitCounts, resolvePageFromUrl, canViewItem]);

  // Sync recent pages and frequency counter whenever pathname changes (tracks actual navigation history)
  useEffect(() => {
    if (!pathname || typeof window === 'undefined' || !searchablePages.length) return;
    const isIgnored = ['/login', '/logout', '/unauthorized', '/not-found', '/error'].some((p) => pathname.includes(p));
    if (isIgnored) return;

    const matchedPage = resolvePageFromUrl(pathname);
    if (!matchedPage) return;

    // Record page visit frequency
    recordPageVisit(matchedPage);

    setRecentSearches((prev) => {
      // Avoid duplicate state update if top item is already this page
      if (prev.length > 0 && (prev[0].url === matchedPage.url || prev[0].key === matchedPage.key)) {
        return prev;
      }
      const updated = [
        matchedPage,
        ...prev.filter((item) => item.url !== matchedPage.url && item.key !== matchedPage.key)
      ].slice(0, 8);

      try {
        localStorage.setItem('tcl_recent_page_searches', JSON.stringify(updated));
      } catch (err) {}
      return updated;
    });
  }, [pathname, searchablePages, resolvePageFromUrl, recordPageVisit]);

  // Backfill from navigation history stack (sessionStorage) on load
  useEffect(() => {
    if (typeof window === 'undefined' || !searchablePages.length) return;
    try {
      const navStack = JSON.parse(sessionStorage.getItem('nav_history_stack') || '[]');
      if (Array.isArray(navStack) && navStack.length > 0) {
        const resolvedFromStack = [...navStack]
          .reverse()
          .map((url) => resolvePageFromUrl(url))
          .filter(Boolean);

        if (resolvedFromStack.length > 0) {
          setRecentSearches((prev) => {
            const combined = [...prev];
            for (const item of resolvedFromStack) {
              if (!combined.some((c) => c.url === item.url || c.key === item.key)) {
                combined.push(item);
              }
            }
            const trimmed = combined.slice(0, 8);
            try {
              localStorage.setItem('tcl_recent_page_searches', JSON.stringify(trimmed));
            } catch (err) {}
            return trimmed;
          });
        }
      }
    } catch (e) {}
  }, [searchablePages, resolvePageFromUrl]);

  // Reset selected index when query or results change
  useEffect(() => {
    setSelectedIndex(0);
  }, [debouncedQuery, searchResults.length]);

  const { startTransition } = usePageTransition();

  // Handle page navigation
  const handleSelectPage = useCallback((page) => {
    if (!page || !page.url) return;

    setNavigatingItem(page);

    // Trigger visible page loading transition
    if (typeof startTransition === 'function') {
      startTransition(page.label);
    }

    // Record page visit frequency
    recordPageVisit(page);

    // Save to recent searches (keep max 8)
    try {
      const updatedRecent = [
        page,
        ...recentSearches.filter((item) => item.url !== page.url && item.key !== page.key)
      ].slice(0, 8);
      setRecentSearches(updatedRecent);
      localStorage.setItem('tcl_recent_page_searches', JSON.stringify(updatedRecent));
    } catch (err) {}

    // Short delay to render active item spinner then close modal and push route
    setTimeout(() => {
      setIsOpen(false);
      setQuery('');
      setDebouncedQuery('');
      setIsSearching(false);
      setNavigatingItem(null);
      router.push(page.url);
    }, 120);
  }, [recentSearches, router, startTransition, recordPageVisit]);

  // Clear recent searches
  const handleClearRecent = (e) => {
    e.stopPropagation();
    setRecentSearches([]);
    try {
      localStorage.removeItem('tcl_recent_page_searches');
    } catch (err) {}
  };

  // Filter recent searches by view permission
  const filteredRecentSearches = useMemo(() => {
    return recentSearches.filter(canViewItem);
  }, [recentSearches, canViewItem]);

  // Unified list of navigable items when search query is empty (Recent Pages + Quick Jump)
  const idleNavigableItems = useMemo(() => {
    return [...filteredRecentSearches, ...frequentPages];
  }, [filteredRecentSearches, frequentPages]);

  // Active list of items currently navigable via keyboard
  const activeNavigableList = debouncedQuery.trim() ? searchResults : idleNavigableItems;

  // Keyboard navigation inside modal input
  const handleKeyDown = (e) => {
    const total = activeNavigableList.length;
    if (total === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % total);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + total) % total);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeNavigableList[selectedIndex]) {
        handleSelectPage(activeNavigableList[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
    }
  };

  // Scroll active item into view
  useEffect(() => {
    if (resultsContainerRef.current) {
      const activeEl = resultsContainerRef.current.querySelector(
        '.page-search-item.is-selected, .quick-jump-card.is-selected'
      );
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [selectedIndex]);

  return (
    <>
      {/* Topbar Trigger Button (Desktop & Tablet) */}
      <div className="topbar-search-wrapper d-none d-sm-block">
        <button
          type="button"
          className="topbar-search-btn"
          onClick={() => setIsOpen(true)}
          title={`Quick Page Finder (${isMac ? '⌘K' : 'Ctrl+K'})`}
        >
          <span className="search-btn-icon">
            <IconifyIcon icon="ri:search-line" />
          </span>
          <span className="search-btn-text">Search pages, tabs, modules...</span>
          <span className="search-btn-shortcut">
            <kbd>{isMac ? '⌘' : 'Ctrl'}</kbd>
            <kbd>K</kbd>
          </span>
        </button>
      </div>

      {/* Topbar Trigger Icon Button (Mobile) */}
      <div className="topbar-item d-block d-sm-none">
        <button
          type="button"
          className="topbar-button"
          onClick={() => setIsOpen(true)}
          title="Search pages"
        >
          <IconifyIcon icon="ri:search-line" className="fs-22" />
        </button>
      </div>

      {/* Spotlight Command Palette Modal */}
      <Modal
        show={isOpen}
        onHide={() => setIsOpen(false)}
        centered
        dialogClassName="page-search-modal-dialog"
        contentClassName="page-search-modal-content"
        onEntered={() => inputRef.current?.focus()}
      >
        <div className="page-search-header">
          {isSearchActive || Boolean(navigatingItem) || menuContext?.loading ? (
            <Spinner animation="border" size="sm" variant="primary" className="search-input-spinner me-1" />
          ) : (
            <IconifyIcon icon="ri:search-line" className="search-input-icon text-muted fs-20" />
          )}
          <input
            ref={inputRef}
            type="text"
            className="page-search-input"
            placeholder="Type a page, tab, or module name..."
            value={query}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
          />
          {query ? (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => {
                setQuery('');
                setDebouncedQuery('');
                setIsSearching(false);
                setNavigatingItem(null);
                inputRef.current?.focus();
              }}
              title="Clear search"
            >
              <IconifyIcon icon="ri:close-circle-fill" />
            </button>
          ) : (
            <kbd className="search-modal-esc-hint" onClick={() => setIsOpen(false)}>
              ESC
            </kbd>
          )}
        </div>

        <div className="page-search-body" ref={resultsContainerRef}>
          {isSearchActive ? (
            /* Loading Spinner View while searching is in progress */
            <div className="page-search-loading text-center py-5">
              <div className="search-spinner-wrap mb-3">
                <Spinner animation="border" variant="primary" style={{ width: '2.2rem', height: '2.2rem' }} />
              </div>
              <h6 className="fw-semibold mb-1">Searching pages...</h6>
              <p className="text-muted fs-13 mb-0">
                Finding matching pages, tabs, and modules for &ldquo;<strong>{query}</strong>&rdquo;
              </p>
            </div>
          ) : menuContext?.loading ? (
            /* Loading system permissions */
            <div className="page-search-loading text-center py-5">
              <div className="search-spinner-wrap mb-3">
                <Spinner animation="border" variant="primary" style={{ width: '2.2rem', height: '2.2rem' }} />
              </div>
              <h6 className="fw-semibold mb-1">Loading system pages...</h6>
              <p className="text-muted fs-13 mb-0">Synchronizing accessible modules and permissions...</p>
            </div>
          ) : debouncedQuery.trim() ? (
            /* Results View */
            searchResults.length > 0 ? (
              <div className="page-search-results">
                {Object.entries(groupedResults).map(([moduleName, items]) => (
                  <div key={moduleName} className="page-search-group">
                    <div className="page-search-group-title">
                      <span>{moduleName}</span>
                      <span className="badge bg-light text-secondary rounded-pill fs-11">
                        {items.length}
                      </span>
                    </div>
                    {items.map((item) => {
                      const itemIndex = currentActiveList.findIndex((it) => it.url === item.url && it.label === item.label);
                      const isSelected = itemIndex === selectedIndex;
                      const isItemNavigating = navigatingItem?.url === item.url;

                      return (
                        <div
                          key={item.key + item.url}
                          className={`page-search-item ${isSelected ? 'is-selected' : ''} ${isItemNavigating ? 'is-navigating' : ''}`}
                          onClick={() => handleSelectPage(item)}
                          onMouseEnter={() => setSelectedIndex(itemIndex)}
                          role="button"
                          tabIndex={0}
                        >
                          <div className="page-search-item-icon">
                            {isItemNavigating ? (
                              <Spinner animation="border" size="sm" variant="primary" />
                            ) : (
                              <IconifyIcon icon={item.icon || 'ri:file-list-line'} />
                            )}
                          </div>
                          <div className="page-search-item-content">
                            <div className="page-search-item-title">
                              <HighlightText text={item.label} query={debouncedQuery} />
                            </div>
                            <div className="page-search-item-breadcrumb">
                              {item.breadcrumbs.map((crumb, cIdx) => (
                                <span key={cIdx}>
                                  {cIdx > 0 && <span className="breadcrumb-separator">›</span>}
                                  <span>{crumb}</span>
                                </span>
                              ))}
                            </div>
                          </div>
                          <div className="page-search-item-action">
                            {isItemNavigating ? (
                              <span className="enter-badge d-inline-flex align-items-center gap-1">
                                <Spinner animation="border" size="sm" style={{ width: '0.8rem', height: '0.8rem', borderWidth: '1.5px' }} />
                                <span>Opening...</span>
                              </span>
                            ) : isSelected ? (
                              <span className="enter-badge">
                                <span>Go to page</span>
                                <IconifyIcon icon="ri:corner-down-left-line" className="ms-1" />
                              </span>
                            ) : (
                              <IconifyIcon icon="ri:arrow-right-s-line" className="arrow-hint" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            ) : (
              /* Empty State */
              <div className="page-search-empty text-center py-5">
                <div className="empty-icon-wrap mb-3">
                  <IconifyIcon icon="ri:file-search-line" className="fs-48 text-muted" />
                </div>
                <h6 className="fw-semibold mb-1">No pages found</h6>
                <p className="text-muted fs-13 mb-0">
                  No matching page or tab found for &ldquo;<strong>{debouncedQuery}</strong>&rdquo;. Try searching for &ldquo;Employee&rdquo;, &ldquo;Attendance&rdquo;, &ldquo;GL Wiring&rdquo;, or &ldquo;Payroll&rdquo;.
                </p>
              </div>
            )
          ) : (
            /* Idle View: Recent Searches & Suggested Shortcuts */
            <div className="page-search-idle">
              {filteredRecentSearches.length > 0 && (
                <div className="page-search-group">
                  <div className="page-search-group-title d-flex justify-content-between align-items-center">
                    <span className="d-flex align-items-center gap-1">
                      <IconifyIcon icon="ri:history-line" className="text-primary" />
                      <span>Recent Pages</span>
                    </span>
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 text-decoration-none text-muted fs-12 clear-recent-link"
                      onClick={handleClearRecent}
                    >
                      Clear history
                    </button>
                  </div>
                  {filteredRecentSearches.map((item, idx) => {
                    const isSelected = idx === selectedIndex;
                    const isItemNavigating = navigatingItem?.url === item.url;
                    return (
                      <div
                        key={'recent-' + item.url + idx}
                        className={`page-search-item ${isSelected ? 'is-selected' : ''} ${isItemNavigating ? 'is-navigating' : ''}`}
                        onClick={() => handleSelectPage(item)}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        role="button"
                        tabIndex={0}
                      >
                        <div className="page-search-item-icon recent-icon">
                          {isItemNavigating ? (
                            <Spinner animation="border" size="sm" variant="primary" />
                          ) : (
                            <IconifyIcon icon={item.icon || 'ri:time-line'} />
                          )}
                        </div>
                        <div className="page-search-item-content">
                          <div className="page-search-item-title">{item.label}</div>
                          <div className="page-search-item-breadcrumb text-muted">
                            {item.breadcrumbs?.join(' › ') || item.module}
                          </div>
                        </div>
                        <div className="page-search-item-action">
                          {isItemNavigating ? (
                            <span className="enter-badge d-inline-flex align-items-center gap-1">
                              <Spinner animation="border" size="sm" style={{ width: '0.8rem', height: '0.8rem', borderWidth: '1.5px' }} />
                              <span>Opening...</span>
                            </span>
                          ) : isSelected ? (
                            <span className="enter-badge">
                              <IconifyIcon icon="ri:corner-down-left-line" />
                            </span>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Frequently Used Pages / Quick Jump */}
              {frequentPages.length > 0 && (
                <div className="page-search-group mt-2">
                  <div className="page-search-group-title d-flex justify-content-between align-items-center">
                    <span className="d-flex align-items-center gap-1">
                      <IconifyIcon icon="ri:flashlight-line" className="text-warning" />
                      <span>Quick Jump</span>
                    </span>
                    <span className="text-muted fs-12 fw-normal">Frequently used</span>
                  </div>
                  <div className="quick-jump-grid">
                    {frequentPages.map((item, idx) => {
                      const actualIdx = filteredRecentSearches.length + idx;
                      const isSelected = actualIdx === selectedIndex;
                      const isItemNavigating = navigatingItem?.url === item.url;

                      return (
                        <div
                          key={'frequent-' + item.url + idx}
                          className={`quick-jump-card ${isSelected ? 'is-selected' : ''} ${isItemNavigating ? 'is-navigating' : ''}`}
                          onClick={() => handleSelectPage(item)}
                          onMouseEnter={() => setSelectedIndex(actualIdx)}
                          role="button"
                          tabIndex={0}
                        >
                          <div className="quick-jump-icon">
                            {isItemNavigating ? (
                              <Spinner animation="border" size="sm" variant="primary" />
                            ) : (
                              <IconifyIcon icon={item.icon || 'ri:flashlight-line'} />
                            )}
                          </div>
                          <div className="quick-jump-details">
                            <div className="quick-jump-title">{item.label}</div>
                            <div className="quick-jump-module">{item.module || 'ERP'}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Shortcut Navigation Bar */}
        <div className="page-search-footer">
          <div className="shortcut-hints">
            <span className="hint-item">
              <kbd>↑</kbd> <kbd>↓</kbd> <span className="text-muted">to navigate</span>
            </span>
            <span className="hint-item">
              <kbd>↵</kbd> <span className="text-muted">to select</span>
            </span>
            <span className="hint-item">
              <kbd>esc</kbd> <span className="text-muted">to close</span>
            </span>
          </div>
          <div className="search-count text-muted fs-12">
            {query.trim() ? `${searchResults.length} page${searchResults.length === 1 ? '' : 's'}` : `${searchablePages.length} pages indexed`}
          </div>
        </div>
      </Modal>
    </>
  );
};

export default PageSearch;
