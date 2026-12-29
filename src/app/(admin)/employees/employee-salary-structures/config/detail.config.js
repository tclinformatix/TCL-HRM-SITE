import { Table } from 'react-bootstrap';
import { StatusBadge, formatCurrency, formatDateText } from '@/core';
import { EMPLOYEE_SALARY_STRUCTURES_CONFIG } from './module.config';

function BreakdownTable({ items = [], nameKey }) {
  return (
    <div className="table-responsive border rounded mt-1">
      <Table size="sm" className="mb-0">
        <thead className="table-light">
          <tr>
            <th className="fs-12">Component</th>
            <th className="fs-12 text-end">Amount</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => (
            <tr key={idx}>
              <td className="fs-12">{item.name || item[nameKey]}</td>
              <td className="fs-12 text-end font-monospace">{formatCurrency(item.amount)}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

export function buildSalaryStructureDetailsSections(details) {
  if (!details) return [];

  const emp = details?.employee_details || {};
  const struct = details?.salary_structure_details || {};
  const fullName = details?.employee_full_name || emp?.employee_full_name || details?.employee || 'Employee';
  const employeeId = details?.employee_code || emp?.employee_id || details?.employee || '—';
  const structureName = details?.structure_name || struct?.structure_name || 'Salary Structure';
  const breakdown = details?.salary_breakdown || {};
  const totals = breakdown?.totals || {};
  const allowances = breakdown?.allowances || [];
  const deductions = breakdown?.deductions || [];

  return [
    {
      title: 'Employee Profile',
      titleIcon: 'solar:user-id-broken',
      guideAnchor: 'employee-salary-structures/detail.employee_profile',
      fields: [
        { label: 'Full Name', value: fullName },
        { label: 'Employee ID', value: employeeId, type: 'code' },
        { label: 'Company', value: emp?.company_name || struct?.company_name || '—' },
        { label: 'Department', value: emp?.department || '—' },
        { label: 'Designation', value: emp?.designation || '—' },
      ],
    },
    {
      title: 'Structure & Assignment Specifications',
      titleIcon: 'solar:wallet-money-broken',
      guideAnchor: 'employee-salary-structures/detail.structure_assignment_specifications',
      fields: [
        {
          label: 'Assignment Status',
          value: details?.is_active ? 'active' : 'inactive',
          render: (val) => <StatusBadge value={val} />,
        },
        { label: 'Structure Name', value: structureName || '—' },
        { label: 'Salary Grade', value: struct?.salary_grade_name || '—' },
        {
          label: 'Salary Type',
          value: (details?.salary_type || struct?.salary_type || 'BASE_SALARY').replace(/_/g, ' '),
        },
        {
          label: 'Structure Default Base',
          value:
            struct?.base_salary !== null && struct?.base_salary !== undefined
              ? formatCurrency(struct.base_salary)
              : '—',
          fontMonospace: true,
        },
        {
          label: 'Custom Base Salary',
          value:
            details?.custom_base_salary !== null && details?.custom_base_salary !== undefined
              ? formatCurrency(details.custom_base_salary)
              : 'Not overridden',
          fontMonospace: true,
          fwSemibold: Boolean(details?.custom_base_salary),
        },
        ...(details?.custom_hourly_rate
          ? [
              {
                label: 'Custom Hourly Rate',
                value: formatCurrency(details.custom_hourly_rate),
                fontMonospace: true,
              },
            ]
          : []),
        {
          label: 'Effective From',
          value: details?.effective_from ? formatDateText(details.effective_from) : '—',
          fontMonospace: true,
        },
        {
          label: 'Effective To',
          value: details?.effective_to ? formatDateText(details.effective_to) : 'Present / Open',
          fontMonospace: true,
        },
      ],
    },
    {
      title: 'Salary Breakdown & Financial Components',
      titleIcon: 'solar:calculator-minimalistic-broken',
      guideAnchor: 'employee-salary-structures/detail.salary_breakdown_financial_components',
      fields: [
        {
          label: 'Monthly Base Salary',
          value: breakdown?.monthly_salary
            ? formatCurrency(breakdown.monthly_salary)
            : details?.base_salary
            ? formatCurrency(details.base_salary)
            : '—',
          fontMonospace: true,
          fwSemibold: true,
        },
        {
          label: 'Gross Salary',
          value: totals?.gross_salary ? formatCurrency(totals.gross_salary) : '—',
          fontMonospace: true,
          fwSemibold: true,
        },
        {
          label: 'Total Allowances',
          value: totals?.total_allowances ? formatCurrency(totals.total_allowances) : '0.00',
          fontMonospace: true,
        },
        {
          label: 'Total Deductions',
          value: totals?.total_deductions ? formatCurrency(totals.total_deductions) : '0.00',
          fontMonospace: true,
        },
        {
          label: 'Net Salary',
          value: totals?.net_salary ? formatCurrency(totals.net_salary) : '—',
          fontMonospace: true,
          fwSemibold: true,
        },
        ...(allowances.length > 0
          ? [
              {
                label: 'Allowances Breakdown',
                xl: 12,
                lg: 12,
                md: 12,
                sm: 12,
                render: () => <BreakdownTable items={allowances} nameKey="allowance_name" />,
              },
            ]
          : []),
        ...(deductions.length > 0
          ? [
              {
                label: 'Deductions Breakdown',
                xl: 12,
                lg: 12,
                md: 12,
                sm: 12,
                render: () => <BreakdownTable items={deductions} nameKey="deduction_name" />,
              },
            ]
          : []),
      ],
    },
    {
      title: 'Remarks & Audit Information',
      titleIcon: 'solar:notes-broken',
      guideAnchor: 'employee-salary-structures/detail.remarks_audit_information',
      fields: [
        {
          label: 'Remarks',
          value: details?.remarks || null,
          type: 'textBlock',
          xl: 12,
          lg: 12,
          md: 12,
          sm: 12,
        },
        {
          label: 'Supporting Document',
          value: details?.salary_document_url || null,
          type: 'download',
        },
        {
          label: 'Assigned At',
          value: details?.created_at ? formatDateText(details.created_at) : '—',
          fontMonospace: true,
        },
        {
          label: 'Last Updated',
          value: details?.updated_at ? formatDateText(details.updated_at) : '—',
          fontMonospace: true,
        },
      ],
    },
  ];
}

export const EMPLOYEE_SALARY_STRUCTURE_DETAIL_CONFIG = {
  guideId: 'employee-salary-structures/detail',
  actions: EMPLOYEE_SALARY_STRUCTURES_CONFIG.detailsActions,
  fallbackUrl: EMPLOYEE_SALARY_STRUCTURES_CONFIG.basePath,
  title: (record) => {
    const empName =
      record?.employee_full_name || record?.employee_details?.employee_full_name || record?.employee || 'Employee';
    const structName =
      record?.structure_name || record?.salary_structure_details?.structure_name || 'Salary Structure';
    return `${empName} - ${structName}`;
  },
  subtitle: (record) => {
    const empId = record?.employee_code || record?.employee_details?.employee_id || record?.employee || '';
    const effective = record?.effective_from ? formatDateText(record.effective_from) : '—';
    return `ID: ${empId} | Effective: ${effective}`;
  },
  status: (record) => (record?.is_active ? 'active' : 'inactive'),
  sections: (record) => buildSalaryStructureDetailsSections(record),
};

export default EMPLOYEE_SALARY_STRUCTURE_DETAIL_CONFIG;
