export const VENDORS_DETAIL_CONFIG = {
  guideId: 'vendors/detail',
  fallbackUrl: '/vendor-management/vendors',
  title: (record) => record?.vendor_name || record?.supplier_name || 'Vendor Details',
  subtitle: (record) => [record?.vendor_code, record?.company_name].filter(Boolean).join(' · '),
  status: (record) => (record?.is_active ? 'ACTIVE' : 'INACTIVE'),
  status_display: (record) => (record?.is_active ? 'Active' : 'Inactive'),
  actions: ['edit', 'history'],
  statsGuideAnchor: 'vendors/detail.stats',
  stats: (record) => [
    {
      label: 'Vendor Kind',
      value: record?.is_local_shop ? 'Local Shop' : 'Full Supplier',
      icon: 'solar:shop-2-broken',
      variant: record?.is_local_shop ? 'info' : 'primary',
    },
    {
      label: 'Origin',
      value: record?.is_a_foreign_supplier ? 'Foreign' : 'Local',
      icon: 'solar:global-broken',
      variant: record?.is_a_foreign_supplier ? 'warning' : 'secondary',
    },
    {
      label: 'Assigned Types',
      value: String(record?.type_assignments?.length ?? 0),
      icon: 'solar:tag-broken',
      variant: 'info',
    },
    {
      label: 'Capabilities',
      value: String(record?.capabilities?.length ?? 0),
      icon: 'solar:box-broken',
      variant: 'success',
    },
  ],
  sections: [
    {
      key: 'contact',
      title: 'Contact & Address',
      icon: 'solar:phone-calling-broken',
      guideAnchor: 'vendors/detail.overview',
      fields: [
        { label: 'Contact No', key: 'contact_no', type: 'code' },
        { label: 'Email', key: 'email' },
        { label: 'Representative', key: 'representative' },
        { label: 'Country', key: 'country' },
        { label: 'Office Address', key: 'office_address', xl: 12, lg: 12, sm: 12 },
      ],
    },
    {
      key: 'banking',
      title: 'Bank & Tax Registration',
      icon: 'solar:banknote-2-broken',
      guideAnchor: 'vendors/detail.banking',
      fields: [
        { label: 'Bank', key: 'bank_name' },
        { label: 'Branch', key: 'branch_name' },
        { label: 'Account Name', key: 'account_name' },
        { label: 'Account No', key: 'account_no', type: 'code' },
        { label: 'Routing No', key: 'bank_routing_no', type: 'code' },
        { label: 'TIN', key: 'tin_no', type: 'code' },
        { label: 'BIN', key: 'bin_no', type: 'code' },
      ],
    },
  ],
};

export default VENDORS_DETAIL_CONFIG;
