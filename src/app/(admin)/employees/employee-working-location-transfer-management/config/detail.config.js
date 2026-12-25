import { formatDateText } from '@/core';
import { buildLocationTransferSections } from '../../_shared/locationTransferDetail';
import { WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG } from './module.config';

export function buildWorkingLocationTransferManagementSections(details) {
  return buildLocationTransferSections(details, {
    routeAnchor: 'employee-working-location-transfer-management/detail.transfer_route_schedule',
    reasonAnchor: 'employee-working-location-transfer-management/detail.transfer_reason_justification',
    profileAnchor: 'employee-working-location-transfer-management/detail.employee_initiator_profile',
    routeTitleIcon: 'solar:routing-2-broken',
    emptyReasonText: 'No specific reason statement provided.',
  });
}

export const WORKING_LOCATION_TRANSFER_MANAGEMENT_DETAIL_CONFIG = {
  guideId: 'employee-working-location-transfer-management/detail',
  actions: WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG.detailsActions,
  fallbackUrl: WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG.basePath,
  title: () => 'Working Location Transfer',
  subtitle: (record) => {
    const name = record?.employee_details?.employee_full_name || '—';
    const empId = record?.employee_details?.employee_id || '—';
    const effective = record?.transfer_date ? formatDateText(record.transfer_date) : '—';
    return `Employee: ${name} (${empId}) | Effective Date: ${effective}`;
  },
  status: (record) => record?.status_display || record?.status,
  sections: (record) => buildWorkingLocationTransferManagementSections(record),
};

export default WORKING_LOCATION_TRANSFER_MANAGEMENT_DETAIL_CONFIG;
