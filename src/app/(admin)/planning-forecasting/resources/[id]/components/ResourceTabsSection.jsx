'use client'

import { CrudTabs } from '@/core'
import SkillsTab from './SkillsTab'
import RatesTab from './RatesTab'
import AvailabilityTab from './AvailabilityTab'

const RESOURCE_TABS = [
  {
    key: 'skills',
    label: 'Skills',
    icon: 'solar:medal-star-broken',
    component: SkillsTab,
  },
  {
    key: 'rates',
    label: 'Rates',
    icon: 'solar:money-bag-broken',
    component: RatesTab,
  },
  {
    key: 'availability',
    label: 'Availability',
    icon: 'solar:calendar-broken',
    component: AvailabilityTab,
  },
]

export default function ResourceTabsSection({ resource, can = {}, reload }) {
  if (!resource) return null

  return (
    <div className="mt-3">
      <CrudTabs
        tabs={RESOURCE_TABS}
        tabKey="tab"
        defaultTab="skills"
        can={can}
        record={resource}
        reload={reload}
      />
    </div>
  )
}
