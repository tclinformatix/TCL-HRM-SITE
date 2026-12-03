import { formatDateText } from '@/core';
import { buildLocationTransferSections } from '../../_shared/locationTransferDetail';
import { WORKING_LOCATION_TRANSFER_REQUEST_CONFIG } from './module.config';

export function buildWorkingLocationTransferRequestSections(details) {
  return buildLocationTransferSections(details, {
    routeAnchor: 'employee-working-location-transfer-request/detail.transfer_route_schedule',
    reasonAnchor: 'employee-working-location-transfer-request/detail.transfer_reason_justification',
    profileAnchor: 'employee-working-location-transfer-request/detail.employee_initiator_profile',
    routeTitleIcon: 'solar:map-point-wave-broken',
    emptyReasonText: 'No specific reason provided.',
  });
}

export const WORKING_LOCATION_TRANSFER_REQUEST_DETAIL_CONFIG = {
  guideId: 'employee-working-location-transfer-request/detail',
  actions: WORKING_LOCATION_TRANSFER_REQUEST_CONFIG.detailsActions,
  fallbackUrl: WORKING_LOCATION_TRANSFER_REQUEST_CONFIG.basePath,
  title: () => 'My Working Location Transfer Request',
  subtitle: (record) => {
    const effective = record?.transfer_date ? formatDateText(record.transfer_date) : '—';
    return `Effective Date: ${effective}`;
  },
  status: (record) => record?.status_display || record?.status,
  sections: (record) => buildWorkingLocationTransferRequestSections(record),
};

export default WORKING_LOCATION_TRANSFER_REQUEST_DETAIL_CONFIG;
