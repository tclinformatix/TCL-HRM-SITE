import { Table } from 'react-bootstrap';

const TYPE_LABELS = {
  string: 'Text',
  int: 'Whole Number',
  float: 'Decimal',
};

export const VOUCHER_TYPE_DETAIL_CONFIG = {
  hasDetailsPage: false,
  size: 'lg',
  title: (record) => (record?.name ? `Voucher Type — ${record.name}` : 'Voucher Type Details'),
  subtitle: (record) => (record?.code ? `Code: ${record.code}` : 'Accounting Journal'),
  sections: [
    {
      title: 'Voucher Type Overview',
      icon: 'solar:notebook-broken',
      fields: [
        { label: 'Code', key: 'code', type: 'code', md: 6 },
        { label: 'Name', key: 'name', md: 6 },
        {
          label: 'Type',
          key: 'category',
          type: 'badge',
          badgeBg: 'primary',
          value: (r) => r?.category || r?.type || '—',
          md: 6,
        },
        { label: 'Company', key: 'company_name', md: 6 },
        { label: 'Default Currency', key: 'default_currency_name', md: 6 },
      ],
    },
    {
      title: 'Custom Required Fields',
      icon: 'solar:checklist-minimalistic-broken',
      hideIfEmpty: false,
      children: ({ record }) => {
        const entries = Object.entries(record?.required_fields || {});
        if (entries.length === 0) {
          return (
            <div className="text-muted fs-13 fst-italic">
              No custom required fields configured.
            </div>
          );
        }
        return (
          <Table bordered size="sm" className="align-middle mb-0 fs-13">
            <thead className="table-light">
              <tr>
                <th>Field Name</th>
                <th>Value Type</th>
                <th>Default Value</th>
              </tr>
            </thead>
            <tbody>
              {entries.map(([name, type]) => (
                <tr key={name}>
                  <td className="font-monospace fw-medium">{name}</td>
                  <td>{TYPE_LABELS[type] || type || 'Text'}</td>
                  <td className="font-monospace">
                    {record?.required_fields_values?.[name] !== undefined &&
                    record?.required_fields_values?.[name] !== ''
                      ? String(record.required_fields_values[name])
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        );
      },
    },
  ],
};

export default VOUCHER_TYPE_DETAIL_CONFIG;
