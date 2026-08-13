'use client'

import SharedRankedBarChart from '@/components/dashboard/RankedBarChart'
import { fmtMoney } from './dashboardHelpers'

/**
 * Inventory's RankedBarChart — the shared chart with inventory's 3-decimal
 * money, which is how the ledger values stock. The shared component defaults to
 * 2 decimals for every other module.
 */
const RankedBarChart = (props) => <SharedRankedBarChart valueFormatter={fmtMoney} {...props} />

export default RankedBarChart
