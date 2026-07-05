'use client'

import React from 'react'
import GanttChart from '@/components/planning/GanttChart'

const GanttTab = ({ tasks = [], dependencies = [] }) => {
  return <GanttChart tasks={tasks} dependencies={dependencies} />
}

export default GanttTab
