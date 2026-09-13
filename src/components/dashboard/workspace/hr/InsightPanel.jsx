'use client'

import { useMemo } from 'react'
import { useLastGood } from '@/components/dashboard/dashboardHelpers'
import InsightBoard from '../InsightBoard'
import { buildInsights, delta } from './hrAnalytics'

/**
 * What the HR numbers on this page mean, and where they are heading.
 *
 * The rendering -- the finding/projection distinction, the dashed border, the
 * "n more" fold -- is `workspace/InsightBoard`, because none of it is about a
 * workforce and the Finance tab needed all of it. What stays here is the part
 * that is: which payloads to read, and how to turn them into findings.
 *
 * ## Cost
 *
 * No request of its own. Every payload here is one a band on this page has
 * already asked for, and `useDashboardQuery` shares it.
 */
const InsightPanel = ({ hr, comparison }) => {
  const { value: workforce } = useLastGood(hr.workforce.data)
  const { value: attendance } = useLastGood(hr.attendance.data)
  const { value: leave } = useLastGood(hr.leave.data)
  const { value: headcountSeries } = useLastGood(hr.headcountSeries.data)
  const { value: attendanceSeries } = useLastGood(hr.attendanceSeries.data)
  const { value: dataQuality } = useLastGood(hr.dataQuality.data)
  const { value: breakdown } = useLastGood(hr.attendanceByDepartment.data)

  const findings = useMemo(() => buildInsights({
    workforce,
    attendance,
    leave,
    headcountSeries,
    attendanceSeries,
    dataQuality,
    breakdown,
    comparison: {
      attendanceRate: delta(
        attendance?.totals?.rate,
        comparison?.attendance?.totals?.rate,
        { unit: 'point' },
      ),
    },
  }), [workforce, attendance, leave, headcountSeries, attendanceSeries,
       dataQuality, breakdown, comparison])

  return <InsightBoard findings={findings} />
}

export default InsightPanel
