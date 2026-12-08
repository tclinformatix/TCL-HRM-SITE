import { DETAILS_ACTIONS } from '@/core';

export const ROUTING_STEPS = {
  delete: {
    label: 'Delete',
    variant: 'danger',
    icon: 'solar:trash-bin-trash-broken',
    message: 'Delete this routing? One that a BOM uses cannot be deleted.',
  },
  copy: {
    label: 'Copy',
    variant: 'primary',
    icon: 'solar:copy-broken',
    message: 'Copy this routing into a new, editable one?',
  },
};

export const buildRoutingSections = (record) => {
  if (!record) return [];
  const totals = (record.operations || []).reduce(
    (t, o) => ({
      setup: t.setup + Number(o.setup_hours || 0),
      run: t.run + Number(o.run_hours_per_unit || 0),
    }),
    { setup: 0, run: 0 }
  );

  return [
    {
      title: 'Routing',
      icon: 'solar:routing-2-broken',
      guideAnchor: 'routings/detail.overview',
      colProps: { lg: 7 },
      columns: 2,
      fields: [
        {
          label: 'For Item',
          key: 'item_name',
          render: (v) => v || 'Any producible item',
        },
        {
          label: 'Setup Hours (total)',
          key: 'operations',
          render: () => totals.setup,
        },
        {
          label: 'Run Hours per Unit (total)',
          key: 'operations',
          render: () => totals.run,
        },
        ...(record.in_use
          ? [
              {
                label: 'Locked',
                key: 'in_use',
                xl: 12,
                lg: 12,
                sm: 12,
                render: () =>
                  'Used by an approved or pending BOM — copy it to change operations.',
              },
            ]
          : []),
        ...(record.remarks
          ? [{ label: 'Remarks', key: 'remarks', xl: 12, lg: 12, sm: 12 }]
          : []),
      ],
    },
  ];
};

export const ROUTINGS_DETAIL_CONFIG = {
  guideId: 'routings/detail',
  actions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.HISTORY],
  sections: buildRoutingSections,
};

export default ROUTINGS_DETAIL_CONFIG;
