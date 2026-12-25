import { StatusBadge, formatDateText } from '@/core';

function LocationBlock({ location }) {
  if (!location) return '—';
  return (
    <div>
      <div className="fw-semibold text-body-emphasis">{location.name}</div>
      {location.location_code && (
        <div className="text-muted fs-11 font-monospace">{location.location_code}</div>
      )}
    </div>
  );
}

export function buildLocationTransferSections(
  details,
  {
    routeAnchor,
    reasonAnchor,
    profileAnchor,
    routeTitleIcon = 'solar:routing-2-broken',
    emptyReasonText = 'No specific reason statement provided.',
  }
) {
  if (!details) return [];

  const emp = details?.employee_details || {};
  const init = details?.initiated_by_details || {};

  return [
    {
      title: 'Transfer Route & Schedule',
      titleIcon: routeTitleIcon,
      guideAnchor: routeAnchor,
      fields: [
        {
          label: 'Status',
          value: details?.status_display || details?.status,
          render: (val) => <StatusBadge value={val} />,
        },
        {
          label: 'Transfer Applied',
          value: details?.transfer_applied ? 'Yes' : 'No',
        },
        {
          label: 'Transfer Effective Date',
          value: details?.transfer_date ? formatDateText(details.transfer_date) : '—',
          fontMonospace: true,
        },
        {
          label: 'Current Location',
          value: details?.current_location_details,
          render: (loc) => <LocationBlock location={loc} />,
        },
        {
          label: 'Destination Location',
          value: details?.transferred_location_details,
          render: (loc) => <LocationBlock location={loc} />,
        },
        {
          label: 'Requested At',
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
    {
      title: 'Transfer Reason & Justification',
      titleIcon: 'solar:document-text-broken',
      guideAnchor: reasonAnchor,
      fields: [
        {
          label: 'Reason Statement',
          value: details?.reason || null,
          type: 'textBlock',
          emptyText: emptyReasonText,
          xl: 12,
          lg: 12,
          md: 12,
          sm: 12,
        },
      ],
    },
    {
      title: 'Employee & Initiator Profile',
      titleIcon: 'solar:user-id-broken',
      guideAnchor: profileAnchor,
      fields: [
        { label: 'Employee Name', value: emp?.employee_full_name || '—' },
        { label: 'Employee ID', value: emp?.employee_id || '—', type: 'code' },
        { label: 'Department', value: emp?.employee_department_name || '—' },
        { label: 'Designation', value: emp?.employee_designation_name || '—' },
        { label: 'Employment Status', value: emp?.employee_status || '—' },
        {
          label: 'Initiated By',
          value: init?.employee_full_name
            ? `${init.employee_full_name} (${init.employee_id || '—'})`
            : '—',
        },
      ],
    },
  ];
}
