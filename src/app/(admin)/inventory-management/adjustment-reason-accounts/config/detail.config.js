export const REASON_ACCOUNT_DETAIL_CONFIG = {
  hasDetailsPage: false,
  size: 'md',
  title: (record) =>
    record?.reason_code_display
      ? `Reason Mapping — ${record.reason_code_display}`
      : 'Reason Account Mapping Details',
  subtitle: 'Stock adjustment reason GL account override',
  sections: [
    {
      title: 'Mapping Overview',
      icon: 'solar:book-bookmark-broken',
      fields: [
        {
          label: 'Reason',
          key: 'reason_code_display',
          type: 'badge',
          badgeBg: 'primary',
          md: 6,
        },
        { label: 'Reason Code', key: 'reason_code', type: 'code', md: 6 },
        {
          label: 'Gain / Loss Account',
          key: 'gl_account_name',
          value: (r) =>
            r?.gl_account
              ? r.gl_account_code
                ? `${r.gl_account_code} — ${r.gl_account_name || ''}`
                : r.gl_account_name || String(r.gl_account)
              : 'Not mapped — uses the item category adjustment account',
          md: 12,
        },
        {
          label: 'Status',
          key: 'is_active',
          type: 'status',
          value: (r) => (r?.gl_account ? (r.is_active ? 'Active' : 'Inactive') : 'Unmapped'),
          md: 6,
        },
      ],
    },
  ],
};

export default REASON_ACCOUNT_DETAIL_CONFIG;
