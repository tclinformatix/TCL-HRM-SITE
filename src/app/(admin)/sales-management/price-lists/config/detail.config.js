import { DETAILS_ACTIONS, PERMISSIONS } from '@/core';
import {
  PRICE_LIST_KIND_LABELS,
  PRICE_LIST_SCOPE_LABELS,
  describePriceListScope,
  formatDate,
  isPriceListDraft,
  isPriceListEditable,
} from '../utils/helper';

export const PRICE_LIST_DETAIL_ACTIONS = [
  {
    key: DETAILS_ACTIONS.SUBMIT,
    permission: PERMISSIONS.SUBMIT,
    apiMethod: 'submit',
    placement: 'primary',
    variant: 'primary',
    icon: 'solar:arrow-right-up-broken',
    label: 'Submit for Approval',
    visibleWhen: isPriceListEditable,
    confirm: {
      title: 'Submit Price List',
      message:
        'Submit this price list for approval? Once submitted, prices cannot be edited directly.',
      confirmLabel: 'Submit for Approval',
      variant: 'primary',
      irreversible: false,
    },
  },
  {
    key: DETAILS_ACTIONS.ARCHIVE,
    permission: PERMISSIONS.UPDATE,
    apiMethod: 'archive',
    placement: 'dropdown',
    variant: 'soft-secondary',
    icon: 'solar:archive-broken',
    label: 'Archive',
    visibleWhen: (record) =>
      String(record?.status || '').toUpperCase() === 'APPROVED',
    requiresReason: false,
    confirm: {
      title: 'Archive Price List',
      message:
        'Supersede this approved price list so it stops applying to new quotes and orders?',
      confirmLabel: 'Archive',
      variant: 'warning',
    },
  },
  {
    key: DETAILS_ACTIONS.EDIT,
    permission: PERMISSIONS.UPDATE,
    placement: 'dropdown',
    variant: 'warning',
    icon: 'solar:pen-2-broken',
    label: 'Edit Price List',
    visibleWhen: isPriceListEditable,
    statusFallback: (s) =>
      ['DRAFT', 'REJECTED'].includes(String(s || '').toUpperCase()),
  },
  {
    key: DETAILS_ACTIONS.DELETE,
    permission: PERMISSIONS.DELETE,
    placement: 'dropdown',
    variant: 'danger',
    icon: 'solar:trash-bin-trash-broken',
    label: 'Delete Draft',
    visibleWhen: isPriceListDraft,
    statusFallback: (s) => String(s || '').toUpperCase() === 'DRAFT',
  },
  DETAILS_ACTIONS.HISTORY,
];

export const buildPriceListStats = (record) => {
  if (!record) return [];
  const lineCount = Array.isArray(record.lines)
    ? record.lines.length
    : Number(record.line_count || 0);

  return [
    {
      label: 'Version',
      value: `v${record.version ?? 1}`,
      sub: record.previous_version
        ? `Previous v${record.previous_version}`
        : 'Initial version',
      icon: 'solar:layers-minimalistic-broken',
      variant: 'primary',
    },
    {
      label: 'Scope',
      value:
        PRICE_LIST_SCOPE_LABELS[record.scope] ||
        record.scope ||
        'All customers',
      sub: PRICE_LIST_KIND_LABELS[record.kind] || record.kind || 'Sales',
      icon: 'solar:users-group-rounded-broken',
      variant: 'info',
    },
    {
      label: 'Priority & Currency',
      value: String(record.priority ?? 100),
      sub: `Currency: ${record.currency_code || 'Base currency'}`,
      icon: 'solar:tag-price-broken',
      variant: 'warning',
    },
    {
      label: 'Item Lines',
      value: String(lineCount),
      sub: record.valid_to
        ? `Until ${formatDate(record.valid_to)}`
        : `From ${formatDate(record.valid_from)}`,
      icon: 'solar:list-check-broken',
      variant: lineCount > 0 ? 'success' : 'secondary',
    },
  ];
};

export const buildPriceListSections = (record) => {
  if (!record) return [];
  return [
    {
      title: 'Price List Overview',
      icon: 'solar:tag-price-broken',
      guideAnchor: 'price-lists/detail.overview',
      columns: 2,
      fields: [
        { label: 'Code', key: 'code', fontMonospace: true },
        { label: 'Name', key: 'name' },
        {
          label: 'Kind',
          key: 'kind',
          render: (v) => PRICE_LIST_KIND_LABELS[v] || v || '—',
        },
        {
          label: 'Scope',
          key: 'scope',
          render: (_, rec) => describePriceListScope(rec),
        },
        {
          label: 'Currency',
          key: 'currency_code',
          render: (v) => v || 'Base currency',
        },
        {
          label: 'Priority',
          key: 'priority',
          fontMonospace: true,
        },
        {
          label: 'Valid From',
          key: 'valid_from',
          render: (v) => formatDate(v),
        },
        {
          label: 'Valid To',
          key: 'valid_to',
          render: (v) => formatDate(v),
        },
        { label: 'Created By', key: 'created_by_name' },
        { label: 'Approved By', key: 'approved_by_name' },
        {
          label: 'Notes',
          key: 'notes',
          xl: 12,
          lg: 12,
          sm: 12,
          placeholder: '—',
        },
      ],
    },
  ];
};

export const PRICE_LISTS_DETAIL_CONFIG = {
  guideId: 'price-lists/detail',
  statsGuideAnchor: 'price-lists/detail.stats',
  actions: PRICE_LIST_DETAIL_ACTIONS,
  stats: buildPriceListStats,
  sections: buildPriceListSections,
};

export default PRICE_LISTS_DETAIL_CONFIG;
