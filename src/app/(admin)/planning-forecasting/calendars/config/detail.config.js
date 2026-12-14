import { DETAILS_ACTIONS, smartHumanizeLabel } from '@/core'

export const CALENDAR_DETAIL_CONFIG = {
  title: (rec) => rec?.name || 'Calendar Details',
  subtitle: (rec) =>
    [rec?.calendar_type ? smartHumanizeLabel(rec.calendar_type) : null, rec?.timezone]
      .filter(Boolean)
      .join(' · '),
  actions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  stats: (rec) => [
    {
      label: 'Type',
      value: rec?.calendar_type ? smartHumanizeLabel(rec.calendar_type) : '—',
      icon: 'solar:calendar-broken',
      variant: 'primary',
    },
    {
      label: 'Default',
      value: rec?.is_default ? 'Company Default' : 'Standard',
      icon: 'solar:star-broken',
      variant: rec?.is_default ? 'success' : 'secondary',
    },
    {
      label: 'Workdays',
      value: rec?.workday_count ?? rec?.workdays?.filter((w) => w.is_working)?.length ?? rec?.workdays?.length ?? 0,
      icon: 'solar:calendar-mark-broken',
      variant: 'info',
    },
    {
      label: 'Holidays',
      value: rec?.holiday_count ?? rec?.holidays?.length ?? 0,
      sub: `${rec?.shifts?.length ?? 0} shifts`,
      icon: 'solar:confetti-broken',
      variant: 'warning',
    },
  ],
  sections: (rec) => [
    {
      title: 'Calendar Specifications',
      icon: 'solar:calendar-broken',
      fields: [
        { label: 'Calendar Name', key: 'name' },
        {
          label: 'Type',
          value: rec?.calendar_type ? smartHumanizeLabel(rec.calendar_type) : '—',
          className: 'text-capitalize',
        },
        { label: 'Timezone', key: 'timezone', type: 'code' },
        {
          label: 'Default',
          value: rec?.is_default ? 'Default' : 'No',
          type: 'badge',
          badgeBg: rec?.is_default ? 'success' : 'secondary',
        },
        {
          label: 'Workdays Count',
          value: rec?.workday_count ?? rec?.workdays?.length ?? 0,
          type: 'code',
        },
        {
          label: 'Holidays Count',
          value: rec?.holiday_count ?? rec?.holidays?.length ?? 0,
          type: 'code',
        },
        {
          label: 'Description',
          key: 'description',
          type: 'textBlock',
          col: 12,
        },
      ],
    },
  ],
}

export default CALENDAR_DETAIL_CONFIG
