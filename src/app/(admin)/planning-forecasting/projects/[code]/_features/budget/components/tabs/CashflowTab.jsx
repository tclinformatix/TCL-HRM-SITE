'use client'

import { useMemo, useState } from 'react'
import { Line } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler } from 'chart.js'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { showToast } from '@/utils/toast'
import { cashflowApi } from '../../utils/budgetApi'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler)

export default function CashflowView({ budget, versionId, cashflow, reload, can }) {
  const [generating, setGenerating] = useState(false)
  const plan = cashflow[0]
  const buckets = useMemo(() => (plan?.buckets || []).slice().sort((a, b) => (a.bucket_date || '').localeCompare(b.bucket_date || '')), [plan])
  
  const data = useMemo(() => ({
    labels: buckets.map((b) => b.bucket_date),
    datasets: [
      { label: 'Outflow', data: buckets.map((b) => Number(b.outflow_amount) || 0), borderColor: '#e96767', backgroundColor: 'rgba(233,103,103,0.1)', fill: true, tension: 0.3 },
      { label: 'Cumulative', data: buckets.map((b) => Number(b.cumulative_amount) || 0), borderColor: '#604ae3', backgroundColor: 'rgba(96,74,227,0.08)', fill: true, tension: 0.3 },
    ],
  }), [buckets])

  const generate = async () => {
    setGenerating(true)
    try {
      await cashflowApi.generate({ budget: budget.id, version: versionId })
      showToast('Cashflow generated.', 'success')
      reload()
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setGenerating(false)
    }
  }

  return (
    <>
      <div className="d-flex justify-content-end mb-3">
        {can.update && <AppButton variant="soft-primary" size="sm" icon="solar:refresh-broken" loading={generating} onClick={generate}>Generate Cashflow</AppButton>}
      </div>
      {buckets.length === 0 ? <InfoAlert variant="info" className="mb-0">No cashflow plan yet. Generate to time-phase outflows across the schedule.</InfoAlert> : (
        <div style={{ minHeight: 320 }}>
          <Line data={data} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'top' } } }} height={320} />
        </div>
      )}
    </>
  )
}
