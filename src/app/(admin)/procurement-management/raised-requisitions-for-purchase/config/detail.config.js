import { DETAILS_ACTIONS } from '@/core';
import {
  renderCreatedByWithCode,
  renderDetailCodeLink,
  renderRaisedRemarks,
} from '../components/detailRenderers';

export const RAISED_REQUISITION_DETAIL_ACTIONS = [
  DETAILS_ACTIONS.EDIT,
  DETAILS_ACTIONS.DELETE,
  DETAILS_ACTIONS.HISTORY,
];

export const buildRaisedRequisitionSections = (record) => {
  const requisitionId = record?.requisition_info?.id || record?.requisition_id;
  const projectId =
    record?.requisition_info?.project_code ||
    record?.requisition_info?.project_id ||
    record?.project_code ||
    record?.project_id;

  return [
    {
      title: 'Overview',
      icon: 'solar:clipboard-list-broken',
      guideAnchor: 'raised-requisitions-for-purchase/detail.overview',
      columns: 3,
      fields: [
        {
          label: 'Requisition No',
          key: 'requisition_no_display',
          render: () =>
            renderDetailCodeLink({
              href: requisitionId
                ? `/requisition-management/requisition-details/${requisitionId}?from=raised`
                : '',
              title: 'Click to view Requisition Details',
              children: record?.requisition_no_display || '—',
            }),
        },
        {
          label: 'Project Name',
          key: 'requisition_info.project_name',
        },
        {
          label: 'Project Code',
          key: 'requisition_info.project_code',
          render: () =>
            renderDetailCodeLink({
              href: projectId
                ? `/project-management/project/${projectId}`
                : '',
              title: 'Click to view Project Details',
              children: record?.requisition_info?.project_code || '—',
            }),
        },
        {
          label: 'Created By',
          key: 'created_by_name',
          render: () =>
            renderCreatedByWithCode(
              record?.created_by_name,
              record?.created_by
            ),
        },
        {
          label: 'Created At',
          key: 'created_at',
          mono: true,
          render: (val) =>
            val ? new Date(val).toLocaleString('en-GB') : '—',
        },
        {
          label: 'Remarks',
          key: 'remarks',
          colSpan: 12,
          render: renderRaisedRemarks,
        },
      ],
    },
  ];
};

export const RAISED_REQUISITION_DETAIL_CONFIG = {
  guideId: 'raised-requisitions-for-purchase/detail',
  actions: RAISED_REQUISITION_DETAIL_ACTIONS,
  sections: buildRaisedRequisitionSections,
};

export default RAISED_REQUISITION_DETAIL_CONFIG;
