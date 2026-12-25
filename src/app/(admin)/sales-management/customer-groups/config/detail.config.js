export const CUSTOMER_GROUP_DETAIL_CONFIG = {
  hasDetailsPage: false,
  size: 'md',
  title: (record) => (record?.name ? `Customer Group — ${record.name}` : 'Customer Group Details'),
  subtitle: (record) => (record?.code ? `Code: ${record.code}` : 'Sales Customer Group'),
  sections: [
    {
      title: 'Group Configuration',
      icon: 'solar:users-group-rounded-broken',
      fields: [
        { label: 'Code', key: 'code', type: 'code', md: 6 },
        {
          label: 'Status',
          key: 'is_active',
          type: 'status',
          value: (r) => (r?.is_active !== false ? 'Active' : 'Inactive'),
          md: 6,
        },
        { label: 'Group Name', key: 'name', md: 6 },
        { label: 'Customers', key: 'customer_count', md: 6 },
        {
          label: 'Default Payment Term',
          key: 'default_payment_term_name',
          value: (r) => r?.default_payment_term_name || '—',
          md: 6,
        },
        {
          label: 'Receivable Account',
          key: 'ar_account_name',
          value: (r) => r?.ar_account_name || 'Sales configuration default',
          md: 6,
        },
        {
          label: 'Default Credit Limit',
          key: 'default_credit_limit',
          type: 'currency',
          md: 6,
        },
        {
          label: 'Description',
          key: 'description',
          type: 'textBlock',
          md: 12,
        },
      ],
    },
  ],
};

export default CUSTOMER_GROUP_DETAIL_CONFIG;
