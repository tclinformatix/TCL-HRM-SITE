import { Table } from 'react-bootstrap';
import { describeTerm } from '../../customers/utils/helper';

export const PAYMENT_TERM_DETAIL_CONFIG = {
  hasDetailsPage: false,
  size: 'md',
  title: (record) => (record?.name ? `Payment Term — ${record.name}` : 'Payment Term Details'),
  subtitle: (record) => (record?.code ? `Code: ${record.code}` : 'Sales Payment Term'),
  sections: [
    {
      title: 'Term Details',
      icon: 'solar:calendar-mark-broken',
      fields: [
        { label: 'Code', key: 'code', type: 'code', md: 6 },
        {
          label: 'Status',
          key: 'is_active',
          type: 'status',
          value: (r) => (r?.is_active !== false ? 'Active' : 'Inactive'),
          md: 6,
        },
        { label: 'Payment Term', key: 'name', md: 6 },
        {
          label: 'Schedule Summary',
          key: 'schedule',
          value: (r) => (r ? describeTerm(r) : '—'),
          md: 6,
        },
        {
          label: 'Due After (days)',
          key: 'due_days',
          value: (r) => `${r?.due_days ?? 0} days`,
          md: 4,
        },
        {
          label: 'Discount %',
          key: 'discount_percent',
          value: (r) => `${r?.discount_percent ?? 0}%`,
          md: 4,
        },
        {
          label: 'Discount Window',
          key: 'discount_days',
          value: (r) => `${r?.discount_days ?? 0} days`,
          md: 4,
        },
        {
          label: 'Description',
          key: 'description',
          type: 'textBlock',
          md: 12,
        },
      ],
    },
    {
      title: 'Instalment Breakdown',
      icon: 'solar:pie-chart-2-broken',
      hideIfEmpty: true,
      children: ({ record }) => {
        const list = Array.isArray(record?.installments) ? record.installments : [];
        if (list.length === 0) return null;
        return (
          <Table bordered size="sm" className="align-middle mb-0 fs-13">
            <thead className="table-light">
              <tr>
                <th>#</th>
                <th>Percent</th>
                <th>Due After (days)</th>
              </tr>
            </thead>
            <tbody>
              {list.map((inst, idx) => (
                <tr key={idx}>
                  <td>{idx + 1}</td>
                  <td className="font-monospace">{inst.percent}%</td>
                  <td className="font-monospace">{inst.due_days} days</td>
                </tr>
              ))}
            </tbody>
          </Table>
        );
      },
    },
  ],
};

export default PAYMENT_TERM_DETAIL_CONFIG;
