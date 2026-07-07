'use client'

import { useState } from 'react'
import { Card, CardBody } from 'react-bootstrap'
import CardTabs from '@/components/ui/CardTabs'

import RegisterTab from './components/tabs/register/RegisterTab'
import MeetingsTab from './components/tabs/meetings/MeetingsTab'
import DecisionsTab from './components/tabs/decisions/DecisionsTab'
import EscalationsTab from './components/tabs/escalations/EscalationsTab'

const SUB_TABS = [
  { eventKey: 'register', label: 'Register & Matrix', icon: 'solar:users-group-two-rounded-broken' },
  { eventKey: 'meetings', label: 'Meetings', icon: 'solar:videocamera-broken' },
  { eventKey: 'decisions', label: 'Decisions', icon: 'solar:gavel-broken' },
  { eventKey: 'escalations', label: 'Escalations', icon: 'solar:siren-broken' },
]

const ALLOW_ALL = { create: true, update: true, delete: true, auditView: true, auditViewModel: true }

const StakeholdersTab = ({ projectCode, companyId, can = ALLOW_ALL }) => {
  const [activeTab, setActiveTab] = useState('register')
  return (
    <Card className="border">
      <CardTabs tabs={SUB_TABS} activeKey={activeTab} onSelect={setActiveTab} />
      <CardBody>
        {activeTab === 'register' && <RegisterTab projectCode={projectCode} companyId={companyId} can={can} />}
        {activeTab === 'meetings' && <MeetingsTab projectCode={projectCode} companyId={companyId} can={can} />}
        {activeTab === 'decisions' && <DecisionsTab projectCode={projectCode} companyId={companyId} can={can} />}
        {activeTab === 'escalations' && <EscalationsTab projectCode={projectCode} companyId={companyId} can={can} />}
      </CardBody>
    </Card>
  )
}

export default StakeholdersTab
