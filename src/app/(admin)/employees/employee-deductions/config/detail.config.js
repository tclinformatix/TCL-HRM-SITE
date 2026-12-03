import { Badge } from 'react-bootstrap';
import { StatusBadge, formatCurrency, formatDateText } from '@/core';
import { EMPLOYEE_DEDUCTIONS_CONFIG } from './module.config';

export function buildEmployeeDeductionDetailsSections(details) {
  if (!details) return [];

  const employee = details?.employee_details || {};
  const employeeName = employee?.employee_full_name || details?.employee_full_name || 'Employee';
  const employeeId = details?.employee || employee?.employee_id || '—';
  const deduction = details?.deduction_type_details || {};
  const deductionName = deduction?.deduction_name || details?.deduction_name || 'Deduction';
  const deductionCode = deduction?.deduction_code || details?.deduction_code || '—';
  const category = deduction?.category || details?.deduction_category || 'GENERAL';
  const isStatutory = String(category).toUpperCase() === 'STATUTORY';

  return [
    {
      title: 'Employee Profile',
      titleIcon: 'solar:user-id-broken',
      guideAnchor: 'employee-deductions/detail.employee_profile',
      fields: [
        { label: 'Full Name', value: employeeName },
        { label: 'Employee ID', value: employeeId, type: 'code' },
        { label: 'Company', value: employee?.company_name || '—' },
        { label: 'Department', value: employee?.department || '—' },
        { label: 'Designation', value: employee?.designation || '—' },
      ],
    },
    {
      title: 'Deduction Specifications',
      titleIcon: 'solar:hand-money-broken',
      guideAnchor: 'employee-deductions/detail.deduction_specifications',
      fields: [
        { label: 'Deduction Item', value: deductionName },
        { label: 'Deduction Code', value: deductionCode, type: 'code' },
        { label: 'Assigned Amount', value: formatCurrency(details?.amount), fontMonospace: true },
        {
          label: 'Override Amount',
          value: formatCurrency(details?.override_amount || details?.amount),
          fontMonospace: true,
        },
        {
          label: 'Default Base Amount',
          value: formatCurrency(deduction?.default_amount),
          fontMonospace: true,
        },
        {
          label: 'Max Deduction Limit',
          value: formatCurrency(details?.max_deduction_amount || deduction?.max_deduction_amount),
          fontMonospace: true,
        },
        ...(details?.override_max_deduction_amount
          ? [
              {
                label: 'Override Max Limit',
                value: formatCurrency(details.override_max_deduction_amount),
                fontMonospace: true,
              },
            ]
          : []),
        {
          label: 'Category',
          value: category,
          render: (cat) => (
            <Badge
              bg={isStatutory ? 'danger-subtle' : 'info-subtle'}
              className={`border ${
                isStatutory ? 'text-danger border-danger-subtle' : 'text-info border-info-subtle'
              } px-2 py-1 fs-11`}
            >
              {cat}
            </Badge>
          ),
        },
        {
          label: 'Calculation Type',
          value: deduction?.calculation_type || details?.calculation_type || 'FIXED',
          render: (val) => (
            <span className="badge bg-body-tertiary text-secondary border px-2 py-1 fs-12 font-monospace">
              {val}
            </span>
          ),
        },
        {
          label: 'Mandatory Deduction',
          value: Boolean(deduction?.is_mandatory),
          render: (isMandatory) =>
            isMandatory ? (
              <Badge bg="danger-subtle" className="text-danger border border-danger-subtle px-2 py-1 fs-11">
                Mandatory
              </Badge>
            ) : (
              <Badge bg="secondary-subtle" className="text-secondary border border-secondary-subtle px-2 py-1 fs-11">
                Optional / Voluntary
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
      guideAnchor: 'employee-deductions/detail.validity_timeline',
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

export const EMPLOYEE_DEDUCTION_DETAIL_CONFIG = {
  guideId: 'employee-deductions/detail',
  actions: EMPLOYEE_DEDUCTIONS_CONFIG.detailsActions,
  fallbackUrl: EMPLOYEE_DEDUCTIONS_CONFIG.basePath,
  title: (record) => {
    const employeeName =
      record?.employee_details?.employee_full_name || record?.employee_full_name || 'Employee';
    const deductionName =
      record?.deduction_type_details?.deduction_name || record?.deduction_name || 'Deduction';
    return `${employeeName} - ${deductionName}`;
  },
  subtitle: (record) => {
    const empId = record?.employee || record?.employee_details?.employee_id || '—';
    const code =
      record?.deduction_type_details?.deduction_code || record?.deduction_code || '—';
    const effective = record?.effective_from ? formatDateText(record.effective_from) : '—';
    return `ID: ${empId} | Code: ${code} | Effective: ${effective}`;
  },
  status: (record) => (record?.is_active ? 'ACTIVE' : 'INACTIVE'),
  sections: (record) => buildEmployeeDeductionDetailsSections(record),
};

export default EMPLOYEE_DEDUCTION_DETAIL_CONFIG;
