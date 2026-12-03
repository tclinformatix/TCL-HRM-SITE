import { Badge } from 'react-bootstrap';
import { StatusBadge, formatCurrency, formatDateText } from '@/core';
import { EMPLOYEE_BENEFITS_CONFIG } from './module.config';

export function buildEmployeeBenefitDetailsSections(details) {
  if (!details) return [];

  const employee = details?.employee_details || {};
  const employeeName = employee?.employee_full_name || details?.employee_full_name || 'Employee';
  const employeeId = details?.employee || employee?.employee_id || '—';
  const allowance = details?.allowance_type_details || {};
  const allowanceName = allowance?.allowance_name || details?.allowance_name || 'Benefit';
  const allowanceCode = allowance?.allowance_code || details?.allowance_code || '—';

  return [
    {
      title: 'Employee Profile',
      titleIcon: 'solar:user-id-broken',
      guideAnchor: 'employee-allowances/detail.employee_profile',
      fields: [
        { label: 'Full Name', value: employeeName },
        { label: 'Employee ID', value: employeeId, type: 'code' },
        { label: 'Company', value: employee?.company_name || '—' },
        { label: 'Department', value: employee?.department || '—' },
        { label: 'Designation', value: employee?.designation || '—' },
      ],
    },
    {
      title: 'Benefit Specifications',
      titleIcon: 'solar:wallet-money-broken',
      guideAnchor: 'employee-allowances/detail.benefit_specifications',
      fields: [
        { label: 'Benefit / Allowance', value: allowanceName },
        { label: 'Allowance Code', value: allowanceCode, type: 'code' },
        { label: 'Assigned Amount', value: formatCurrency(details?.amount), fontMonospace: true },
        {
          label: 'Override Amount',
          value: formatCurrency(details?.override_amount || details?.amount),
          fontMonospace: true,
        },
        {
          label: 'Default Base Amount',
          value: formatCurrency(allowance?.default_amount),
          fontMonospace: true,
        },
        {
          label: 'Calculation Type',
          value: allowance?.calculation_type || 'FIXED',
          render: (val) => (
            <span className="badge bg-body-tertiary text-secondary border px-2 py-1 fs-12 font-monospace">
              {val}
            </span>
          ),
        },
        {
          label: 'Taxable Status',
          value: Boolean(allowance?.is_taxable),
          render: (isTaxable) =>
            isTaxable ? (
              <Badge bg="warning-subtle" className="text-warning border border-warning-subtle px-2 py-1 fs-11">
                Taxable
              </Badge>
            ) : (
              <Badge bg="success-subtle" className="text-success border border-success-subtle px-2 py-1 fs-11">
                Tax Exempt
              </Badge>
            ),
        },
        {
          label: 'Mandatory Benefit',
          value: Boolean(allowance?.is_mandatory),
          render: (isMandatory) =>
            isMandatory ? (
              <Badge bg="primary-subtle" className="text-primary border border-primary-subtle px-2 py-1 fs-11">
                Mandatory
              </Badge>
            ) : (
              <Badge bg="secondary-subtle" className="text-secondary border border-secondary-subtle px-2 py-1 fs-11">
                Optional
              </Badge>
            ),
        },
        {
          label: 'Active Status',
          value: details?.is_active ? 'ACTIVE' : 'INACTIVE',
          render: (val) => <StatusBadge value={val} />,
        },
      ],
    },
    {
      title: 'Validity & Timeline',
      titleIcon: 'solar:calendar-date-broken',
      guideAnchor: 'employee-allowances/detail.validity_timeline',
      fields: [
        {
          label: 'Effective From',
          value: details?.effective_from ? formatDateText(details.effective_from) : '—',
          fontMonospace: true,
        },
        {
          label: 'Effective To',
          value: details?.effective_to ? formatDateText(details.effective_to) : 'Present / Open-ended',
          fontMonospace: true,
        },
        { label: 'Remarks', value: details?.remarks || '—' },
        {
          label: 'Record Created At',
          value: details?.created_at ? formatDateText(details.created_at) : '—',
          fontMonospace: true,
        },
        {
          label: 'Last Updated At',
          value: details?.updated_at ? formatDateText(details.updated_at) : '—',
          fontMonospace: true,
        },
      ],
    },
  ];
}

export const EMPLOYEE_BENEFIT_DETAIL_CONFIG = {
  guideId: 'employee-allowances/detail',
  actions: EMPLOYEE_BENEFITS_CONFIG.detailsActions,
  fallbackUrl: EMPLOYEE_BENEFITS_CONFIG.basePath,
  title: (record) => {
    const employeeName =
      record?.employee_details?.employee_full_name || record?.employee_full_name || 'Employee';
    const allowanceName =
      record?.allowance_type_details?.allowance_name || record?.allowance_name || 'Benefit';
    return `${employeeName} - ${allowanceName}`;
  },
  subtitle: (record) => {
    const empId = record?.employee || record?.employee_details?.employee_id || '—';
    const code =
      record?.allowance_type_details?.allowance_code || record?.allowance_code || '—';
    const effective = record?.effective_from ? formatDateText(record.effective_from) : '—';
    return `ID: ${empId} | Code: ${code} | Effective: ${effective}`;
  },
  status: (record) => (record?.is_active ? 'ACTIVE' : 'INACTIVE'),
  sections: (record) => buildEmployeeBenefitDetailsSections(record),
};

export default EMPLOYEE_BENEFIT_DETAIL_CONFIG;
