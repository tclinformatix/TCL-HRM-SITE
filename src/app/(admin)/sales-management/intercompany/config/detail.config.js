import { DETAILS_ACTIONS } from '@/core';
import { flowRows } from '@/components/sales/intercompanyHelpers';

const accountText = (a) => (a ? `${a.code} - ${a.name}` : '—');

export const buildIntercompanyStats = (links = []) => () => {
  const rows = flowRows(links);
  const exceptions = rows.filter((r) => r.status === 'EXCEPTION').length;
  return [
    {
      label: 'Orders',
      value: String(links.length),
      icon: 'solar:cart-large-2-broken',
      variant: 'primary',
    },
    {
      label: 'Bills Raised',
      value: String(rows.filter((r) => r.status === 'BILLED').length),
      icon: 'solar:bill-check-broken',
      variant: 'success',
    },
    {
      label: 'Awaiting Buyer Receipt',
      value: String(rows.filter((r) => r.status === 'AWAITING_GRN').length),
      sub: 'Invoices whose buyer GRN is not approved yet',
      icon: 'solar:hourglass-broken',
      variant: 'warning',
    },
    {
      label: 'Needs Attention',
      value: String(exceptions),
      sub: 'A mirrored step the other company must fix',
      icon: 'solar:danger-triangle-broken',
      variant: exceptions ? 'danger' : 'secondary',
    },
  ];
};

export const buildIntercompanySections = (relation) => {
  if (!relation) return [];
  return [
    {
      title: `Seller · ${relation.seller_name}`,
      icon: 'solar:shop-broken',
      guideAnchor: 'intercompany/detail.seller',
      columns: 2,
      fields: [
        { label: 'Customer for the Buyer', key: 'seller_customer_name' },
        {
          label: 'Due-from Account',
          key: 'due_from',
          render: (v) => accountText(v),
        },
        {
          label: 'Inter-company Revenue',
          key: 'ic_revenue',
          render: (v) =>
            v ? accountText(v) : 'Item revenue account',
        },
        {
          label: 'Price List',
          key: 'price_list_name',
          render: (v) => v || 'Automatic',
        },
      ],
    },
    {
      title: `Buyer · ${relation.buyer_name}`,
      icon: 'solar:buildings-2-broken',
      guideAnchor: 'intercompany/detail.buyer',
      columns: 2,
      fields: [
        { label: 'Vendor for the Seller', key: 'buyer_vendor_name' },
        {
          label: 'Due-to Account',
          key: 'due_to',
          render: (v) => accountText(v),
        },
        { label: 'Receiving Warehouse', key: 'receiving_warehouse_name' },
        { label: 'Document Owner', key: 'buyer_agent_name' },
        ...(relation.notes
          ? [{ label: 'Notes', key: 'notes', xl: 12, lg: 12, sm: 12 }]
          : []),
      ],
    },
  ];
};

export const INTERCOMPANY_DETAIL_CONFIG = {
  guideId: 'intercompany/detail',
  statsGuideAnchor: 'intercompany/detail.stats',
  actions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.HISTORY],
  sections: buildIntercompanySections,
};

export default INTERCOMPANY_DETAIL_CONFIG;
