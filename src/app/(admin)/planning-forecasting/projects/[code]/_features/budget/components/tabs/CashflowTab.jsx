'use client'

import { useMemo, useState } from 'react'
import { Line } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler } from 'chart.js'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { showToast } from '@/utils/toast'
import { cashflowApi } from '../../utils/budgetApi'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler)

export default function CashflowView({ budget, versionId, cashflow, reload, can, openHistory }) {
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
      <div className="d-flex justify-content-end align-items-center gap-2 mb-3">
        {can.update && (
          <AppButton
            variant="soft-primary"
            size="sm"
            icon="solar:refresh-broken"
            loading={generating}
            onClick={generate}
          >
            Generate Cashflow
          </AppButton>
        )}
        {plan && can.auditView && (
          <AppButton
            variant="soft-secondary"
            size="sm"
            icon="solar:history-broken"
            onClick={() => openHistory(() => cashflowApi.history(plan.id), 'Cash Flow Plan History')}
            title="View Cash Flow Plan Audit History"
          >
            Plan History
          </AppButton>
        )}
        <ModelHistoryButton
          show={can.auditViewModel}
          size="sm"
          onClick={() => openHistory(() => cashflowApi.modelHistory(), 'Cash Flow Plan Model History')}
          title="View Cash Flow Plan Model Audit History"
        >
          Plan Audit History
        </ModelHistoryButton>
        <ModelHistoryButton
          show={can.auditViewModel}
          size="sm"
          onClick={() => openHistory(() => cashflowApi.bucketModelHistory(), 'Cash Flow Bucket Model History')}
          title="View Cash Flow Bucket Model Audit History"
        >
          Bucket Audit History
        </ModelHistoryButton>
      </div>
      {buckets.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">
          No cashflow plan yet. Generate to time-phase outflows across the schedule.
        </InfoAlert>
      ) : (
        <>
          <div style={{ minHeight: 320 }} className="mb-4">
            <Line data={data} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'top' } } }} height={320} />
          </div>
          <div>
            <h6 className="fw-semibold mb-2 text-dark">Monthly Outflows</h6>
            <div className="table-responsive">
              <table className="table table-bordered table-hover align-middle small">
                <thead className="table-light text-muted">
                  <tr>
                    <th>Date</th>
                    <th className="text-end">Outflow Amount</th>
                    <th className="text-end">Cumulative Amount</th>
                    {can.auditView && <th className="text-end" style={{ width: 100 }}>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {buckets.map((b) => (
                    <tr key={b.id}>
                      <td>{b.bucket_date}</td>
                      <td className="text-end">{b.outflow_amount != null ? Number(b.outflow_amount).toFixed(3) : '0.000'}</td>
                      <td className="text-end">{b.cumulative_amount != null ? Number(b.cumulative_amount).toFixed(3) : '0.000'}</td>
                      {can.auditView && (
                        <td className="text-end">
                          <AppButton
                            variant="soft-secondary"
                            size="xs"
                            icon="solar:history-broken"
                            onClick={() => openHistory(() => cashflowApi.bucketHistory(b.id), `Bucket History: ${b.bucket_date}`)}
                            title="View Bucket Audit History"
                          />
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </>
  )
}
