'use client'

import React from 'react'
import GanttChart from '@/components/planning/GanttChart'

const GanttTab = ({ tasks = [], dependencies = [], milestones = [], schedule = {}, projectCode = '' }) => (
  <GanttChart
    tasks={tasks}
    dependencies={dependencies}
    milestones={milestones}
    schedule={schedule}
    projectCode={projectCode}
  />
)

export default GanttTab
