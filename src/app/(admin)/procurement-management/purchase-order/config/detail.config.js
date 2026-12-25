import {
  DETAILS_ACTIONS,
  PERMISSIONS,
  formatAmount,
  formatNumber,
} from '@/core';
import { otherSide } from '@/components/sales/intercompanyHelpers';
import {
  PoAccountingTab,
  PoBudgetInsightsTab,
  PoConsumptionTab,
  PoFulfillmentTab,
  PoSettlementTab,
} from '../components/PoDetailTabs';
import {
  renderIntercompanySummary,
  renderPoAdjustmentChips,
  renderPoCreatedBy,
  renderPoDefaultRate,
  renderPoDeliveryContact,
  renderPoSourceRequisition,
  renderPoSourceRfq,
  renderTermsPreviewButton,
} from '../components/detailRenderers';

export const PURCHASE_ORDER_DETAIL_ACTIONS = [
  {
    key: DETAILS_ACTIONS.SUBMIT,
    permission: PERMISSIONS.SUBMIT,
    apiMethod: 'submit',
    recordKey: 'can_submit',
    placement: 'primary',
    variant: 'success',
    icon: 'solar:check-circle-broken',
    label: 'Submit',
    statusFallback: (s) => String(s).toUpperCase() === 'DRAFT',
    confirm: {
      title: 'Submit Purchase Order',
      message:
        'Are you sure you want to submit this Purchase Order for signatory approval?',
      confirmLabel: 'Submit',
      variant: 'success',
      icon: 'solar:check-circle-broken',
      irreversible: false,
    },
  },
  {
    key: DETAILS_ACTIONS.RESUBMIT,
    permission: PERMISSIONS.SUBMIT,
    apiMethod: 'resubmit',
    recordKey: 'can_resubmit',
    placement: 'primary',
    variant: 'warning',
    icon: 'solar:refresh-circle-broken',
    label: 'Resubmit',
    statusFallback: (s) => String(s).toUpperCase() === 'REJECTED',
    confirm: {
      title: 'Resubmit Purchase Order',
      message:
        'Are you sure you want to resubmit this Purchase Order for approval?',
      confirmLabel: 'Resubmit',
      variant: 'warning',
      icon: 'solar:refresh-circle-broken',
      irreversible: false,
    },
  },
  {
    key: DETAILS_ACTIONS.EDIT,
    permission: PERMISSIONS.UPDATE,
    recordKey: 'can_edit',
    placement: 'dropdown',
    variant: 'warning',
    icon: 'solar:pen-2-broken',
    label: 'Edit Purchase Order',
    statusFallback: (s) =>
      ['DRAFT', 'REJECTED'].includes(String(s).toUpperCase()),
  },
  {
    key: DETAILS_ACTIONS.CANCEL,
    permission: PERMISSIONS.CANCEL,
    apiMethod: 'cancel',
    recordKey: 'can_cancel',
    placement: 'dropdown',
    variant: 'danger',
    icon: 'solar:close-circle-broken',
    label: 'Cancel',
    requiresReason: false,
    statusFallback: (s) =>
      ['DRAFT', 'PENDING_APPROVAL'].includes(String(s).toUpperCase()),
    confirm: {
      title: 'Cancel Purchase Order',
      message:
        'Are you sure you want to cancel this Purchase Order? This action cannot be undone.',
      confirmLabel: 'Cancel PO',
      variant: 'danger',
      icon: 'solar:close-circle-broken',
      irreversible: true,
    },
  },
  {
    key: DETAILS_ACTIONS.EXPORT,
    permission: PERMISSIONS.EXPORT,
    placement: 'dropdown',
    variant: 'secondary',
    icon: 'solar:file-download-broken',
    label: 'Download PDF',
    statusFallback: (s) =>
      !['DRAFT', 'REJECTED', 'CANCELLED'].includes(String(s).toUpperCase()),
  },
  {
    key: DETAILS_ACTIONS.EXCEL_EXPORT,
    permission: PERMISSIONS.EXCEL_EXPORT,
    placement: 'dropdown',
    variant: 'secondary',
    icon: 'solar:file-text-broken',
    label: 'Download Excel',
    statusFallback: (s) =>
      !['DRAFT', 'REJECTED', 'CANCELLED'].includes(String(s).toUpperCase()),
  },
  DETAILS_ACTIONS.HISTORY,
];

export const buildPoStats = (record) => {
  if (!record) return [];
  const curr = record?.purchase_currency_code || '';
  const items = record?.line_items || [];
  const prefix = (val) => `${curr} ${formatAmount(val || 0)}`.trim();
  return [
    {
      label: 'Net Payable',
      value: prefix(record.grand_total),
      sub:
        record.settlement_mode === 'EMPLOYEE'
          ? 'To settle with buyer'
          : 'Payable to supplier',
      icon: 'solar:wallet-money-broken',
      variant: 'primary',
    },
    {
      label: 'Lines Total',
      value: prefix(record.lines_total ?? record.subtotal),
      sub: `${items.length} line item${items.length === 1 ? '' : 's'}`,
      icon: 'solar:checklist-minimalistic-broken',
      variant: 'info',
    },
    {
      label: 'VAT / AIT',
      value: `${prefix(record.value_added_tax_amount)} / ${prefix(
        record.advance_income_tax_amount
      )}`,
      sub: 'Input VAT added / AIT withheld',
      icon: 'solar:calculator-minimalistic-broken',
      variant: 'warning',
    },
    {
      label: 'Created',
      value: record.expected_delivery_date
        ? new Date(record.expected_delivery_date).toLocaleDateString('en-GB')
        : '—',
      sub: 'Expected delivery date',
      icon: 'solar:calendar-broken',
      variant: 'success',
    },
  ];
};

export const buildPoSections =
  ({ companyId, onOpenTermsModal } = {}) =>
  (record) => {
    const items = record?.line_items || [];
    const isEmployeeSettled = record?.settlement_mode === 'EMPLOYEE';
    const intercompanySide = otherSide(record?.intercompany);

    const fields = [
      { label: 'PO Number', key: 'po_no', fontMonospace: true },
      ...(isEmployeeSettled
        ? [
            {
              label: 'Settlement',
              key: 'settlement_mode',
              value: 'Employee paid cash at local shops',
            },
            {
              label: 'Purchased By',
              key: 'settlement_employee_name',
            },
            {
              label: 'Shops',
              key: 'supplier_name',
            },
          ]
        : [{ label: 'Supplier', key: 'supplier_name' }]),
      {
        label: 'Source Requisition',
        key: 'requisition_no',
        render: () => renderPoSourceRequisition(record),
      },
      {
        label: 'Source RFQ',
        key: 'source_rfq_no',
        render: () => renderPoSourceRfq(record, companyId),
      },
      { label: 'Purchaser', key: 'purchaser_name' },
      ...(intercompanySide
        ? [
            {
              label: `${intercompanySide.label} · ${intercompanySide.company}`,
              key: 'intercompany',
              render: (val) => renderIntercompanySummary(val),
            },
          ]
        : []),
      {
        label: 'Expected Delivery Date',
        key: 'expected_delivery_date',
        fontMonospace: true,
        render: (val) => (val ? new Date(val).toLocaleDateString('en-GB') : '—'),
      },
      {
        label: 'Delivery Contact Person',
        key: 'delivery_contact_person_name',
        render: () => renderPoDeliveryContact(record),
      },
      {
        label: 'Created By',
        key: 'created_by_name',
        render: () => renderPoCreatedBy(record),
      },
      {
        label: 'Created At',
        key: 'created_at',
        fontMonospace: true,
        render: (val) => (val ? new Date(val).toLocaleString('en-GB') : '—'),
      },
      {
        label: 'Exchange Rate',
        key: 'exchange_rate',
        fontMonospace: true,
        render: (val) => (val ? formatNumber(val) : '1.000'),
      },
      { label: 'Purchase Currency', key: 'purchase_currency_code' },
      { label: 'Exchange Currency', key: 'exchange_currency_code' },
      {
        label: 'Default VAT %',
        key: 'default_value_added_tax_percentage',
        render: (val) =>
          renderPoDefaultRate(val, items, 'value_added_tax_percentage'),
      },
      {
        label: 'Default AIT %',
        key: 'default_advance_income_tax_percentage',
        render: (val) =>
          renderPoDefaultRate(val, items, 'advance_income_tax_percentage'),
      },
      {
        label: 'PO-level Adjustments',
        key: 'adjustments',
        xl: 6,
        lg: 8,
        sm: 12,
        render: (val) => renderPoAdjustmentChips(val),
      },
      {
        label: 'Delivery Address',
        key: 'delivery_address',
        fontMonospace: true,
        placeholder: 'No delivery address provided.',
      },
      {
        label: 'Advance Recovery',
        key: 'advance_recovery_percent',
        render: (val) =>
          val != null
            ? `${Number(val)}% of each bill`
            : 'As much as the open advances allow',
      },
      {
        label: 'Remarks',
        key: 'remarks',
        xl: 12,
        lg: 12,
        sm: 12,
        placeholder: 'No remarks provided.',
      },
      {
        label: 'Commercial Terms',
        key: 'terms_and_conditions_title',
        xl: 12,
        lg: 12,
        sm: 12,
        render: () => renderTermsPreviewButton(onOpenTermsModal),
      },
    ];

    return [
      {
        title: 'Overview',
        icon: 'solar:document-text-broken',
        guideAnchor: 'purchase-order/detail.overview',
        columns: 3,
        fields,
      },
    ];
  };

export const buildPoTabs = (record) => {
  if (!record) return [];
  const items = record.line_items || [];
  const isEditable =
    record.status === 'DRAFT' || record.status === 'REJECTED';
  const isEmployeeSettled = record.settlement_mode === 'EMPLOYEE';

  return [
    {
      key: 'accounting',
      label: 'Accounting & Bills',
      icon: 'solar:wallet-money-broken',
      guideAnchor: 'purchase-order/detail.tab.accounting',
      component: PoAccountingTab,
    },
    {
      key: 'budget',
      label: 'Budget & Price Intelligence',
      icon: 'solar:chart-2-broken',
      guideAnchor: 'purchase-order/detail.tab.budget',
      component: PoBudgetInsightsTab,
    },
    {
      key: 'fulfillment',
      label: 'Fulfillment',
      icon: 'solar:clipboard-check-broken',
      badge: items.length || undefined,
      guideAnchor: 'purchase-order/detail.tab.fulfillment',
      visible: () => !isEditable && items.length > 0,
      component: PoFulfillmentTab,
    },
    {
      key: 'settlement',
      label: 'Employee Settlement',
      icon: 'solar:hand-money-broken',
      guideAnchor: 'purchase-order/detail.tab.settlement',
      visible: () => isEmployeeSettled,
      component: PoSettlementTab,
    },
    {
      key: 'consumption',
      label: 'Issues & Transfers',
      icon: 'solar:transfer-horizontal-broken',
      guideAnchor: 'purchase-order/detail.tab.consumption',
      component: PoConsumptionTab,
    },
  ];
};

export const PURCHASE_ORDER_DETAIL_CONFIG = {
  guideId: 'purchase-order/detail',
  statsGuideAnchor: 'purchase-order/detail.stats',
  actions: PURCHASE_ORDER_DETAIL_ACTIONS,
  stats: buildPoStats,
  sections: buildPoSections(),
  tabs: buildPoTabs,
  defaultTab: 'accounting',
};

export default PURCHASE_ORDER_DETAIL_CONFIG;
