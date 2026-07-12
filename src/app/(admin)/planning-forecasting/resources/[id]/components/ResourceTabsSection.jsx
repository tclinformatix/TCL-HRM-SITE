'use client'

import { Card, CardBody } from 'react-bootstrap'
import CardTabs from '@/components/ui/CardTabs'
import useTabState from '@/hooks/useTabState'
import SkillsTab from './SkillsTab'
import RatesTab from './RatesTab'
import AvailabilityTab from './AvailabilityTab'

const SUB_TABS = [
  {
 eventKey: 'skills',
label: 'Skills',
icon: 'solar:medal-star-broken' 
},
  {
 eventKey: 'rates',
label: 'Rates',
icon: 'solar:money-bag-broken' 
},
  {
 eventKey: 'availability',
label: 'Availability',
icon: 'solar:calendar-broken' 
},
]

export default function ResourceTabsSection({ resource, can }) {
  const [activeTab, setActiveTab] = useTabState('tab', 'skills')

  if (!resource) return null

  return (
    <Card className="border mt-3">
      <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
      <CardBody>
        {activeTab === 'skills' && (
          <SkillsTab resourceId={resource.id} companyId={resource.company} can={can} />
        )}
        {activeTab === 'rates' && (
          <RatesTab resourceId={resource.id} companyId={resource.company} can={can} />
        )}
        {activeTab === 'availability' && (
          <AvailabilityTab resourceId={resource.id} companyId={resource.company} can={can} />
        )}
      </CardBody>
    </Card>
  )
}
