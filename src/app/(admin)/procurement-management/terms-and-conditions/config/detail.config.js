import { DETAILS_ACTIONS } from '@/core';
import { fmtDate } from '@/app/(admin)/requisition-management/requisition-list/utils/helper';
import {
  renderAssignedSuppliers,
  renderTermsHtml,
  renderTermsStatusBadge,
} from '../components/detailRenderers';

export const TERMS_DETAIL_ACTIONS = [
  DETAILS_ACTIONS.EDIT,
  DETAILS_ACTIONS.DELETE,
  DETAILS_ACTIONS.HISTORY,
];

export const TERMS_DETAIL_SECTIONS = [
  {
    title: 'Template Specifications',
    icon: 'solar:document-text-broken',
    guideAnchor: 'terms-and-conditions/detail.overview',
    columns: 3,
    fields: [
      { label: 'Title', key: 'title' },
      { label: 'Company', key: 'company_name' },
      {
        label: 'Status',
        key: 'is_active',
        render: renderTermsStatusBadge,
      },
      {
        label: 'Terms & Conditions',
        key: 'terms_and_conditions',
        colSpan: 12,
        render: renderTermsHtml,
      },
      {
        label: 'Assigned Suppliers',
        key: 'for_supplier',
        colSpan: 12,
        render: renderAssignedSuppliers,
      },
      { label: 'Created By', key: 'created_by_name' },
      {
        label: 'Created At',
        key: 'created_at',
        mono: true,
        render: (val) => (val ? fmtDate(val) : '—'),
      },
      { label: 'Updated By', key: 'updated_by_name' },
      {
        label: 'Updated At',
        key: 'updated_at',
        mono: true,
        render: (val) => (val ? fmtDate(val) : '—'),
      },
    ],
  },
];

export const TERMS_DETAIL_CONFIG = {
  guideId: 'terms-and-conditions/detail',
  actions: TERMS_DETAIL_ACTIONS,
  sections: TERMS_DETAIL_SECTIONS,
};

export default TERMS_DETAIL_CONFIG;
