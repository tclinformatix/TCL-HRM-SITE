'use client'

import { useMemo, useState } from 'react'
import { Line } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler } from 'chart.js'
import AppButton from '@/components/ui/AppButton'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import InfoAlert from '@/components/ui/InfoAlert'
import TableView from '@/components/table/TableView'
import ChartPanel from '@/components/planning/ChartPanel'
import { showToast } from '@/utils/toast'
import { cashflowApi } from '../../utils/budgetApi'
import { useCashflowTableConfig } from '../../hooks/useCashflowTableConfig'
import { formatAmount, formatMoney } from '@/utils/numberFormatter'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler)

export default function CashflowView({ budget, versionId, cashflow, reload, can, openHistory }) {
  const [generating, setGenerating] = useState(false)
  const plan = cashflow[0]

  const { columns, actions } = useCashflowTableConfig({
    can,
    openHistory,
    cashflowApi,
  })
  const buckets = useMemo(() => (plan?.buckets || []).slice().sort((a, b) => (a.bucket_date || '').localeCompare(b.bucket_date || '')), [plan])
  
  const data = useMemo(() => ({
    labels: buckets.map((b) => b.bucket_date),
    datasets: [
      {
        label: 'Outflow in period',
        data: buckets.map((b) => Number(b.outflow_amount) || 0),
        borderColor: '#f43f5e',
        backgroundColor: 'rgba(244, 63, 94, 0.05)',
        borderWidth: 3,
        pointRadius: 4,
        pointHoverRadius: 7,
        pointBackgroundColor: '#ffffff',
        pointBorderColor: '#f43f5e',
        pointBorderWidth: 2,
        pointHoverBackgroundColor: '#f43f5e',
        pointHoverBorderColor: '#ffffff',
        pointHoverBorderWidth: 2,
        fill: true,
        tension: 0.35,
      },
      {
        // `cumulative_amount` is the running NET position (inflow − outflow), so
        // with no inflows booked it is negative. Calling it "Cumulative Outflow"
        // put a −37.4 Cr line under a +37.4 Cr one and read like a sign bug.
        label: 'Cumulative net position',
        data: buckets.map((b) => Number(b.cumulative_amount) || 0),
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99, 102, 241, 0.05)',
        borderWidth: 3,
        pointRadius: 4,
        pointHoverRadius: 7,
        pointBackgroundColor: '#ffffff',
        pointBorderColor: '#6366f1',
        pointBorderWidth: 2,
        pointHoverBackgroundColor: '#6366f1',
        pointHoverBorderColor: '#ffffff',
        pointHoverBorderWidth: 2,
        fill: true,
        tension: 0.35,
      },
    ],
  }), [buckets])

  const options = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: {
        position: 'top',
        align: 'end',
        labels: {
          usePointStyle: true,
          pointStyle: 'circle',
          boxWidth: 8,
          boxHeight: 8,
          padding: 24,
          font: {
            family: 'Inter, system-ui, -apple-system, sans-serif',
            size: 12,
            weight: '500',
          },
          color: '#475569',
        },
      },
      tooltip: {
        enabled: true,
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        titleColor: '#ffffff',
        titleFont: {
          family: 'Inter, system-ui, -apple-system, sans-serif',
          size: 13,
          weight: '600',
        },
        bodyColor: '#e2e8f0',
        bodyFont: {
          family: 'Inter, system-ui, -apple-system, sans-serif',
          size: 12,
        },
        padding: 12,
        cornerRadius: 8,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderWidth: 1,
        usePointStyle: true,
        boxWidth: 8,
        boxHeight: 8,
        boxPadding: 4,
        callbacks: {
          label: function (context) {
            let label = context.dataset.label || ''
            if (label) {
              label += ': '
            }
            if (context.parsed.y !== null) {
              label += formatAmount(context.parsed.y)
            }
            return label
          },
        },
      },
    },
    scales: {
      y: {
        grid: {
          color: (context) => {
            if (context.tick && context.tick.value === 0) {
              return '#cbd5e1'
            }
            return '#f1f5f9'
          },
          lineWidth: (context) => {
            if (context.tick && context.tick.value === 0) {
              return 1.5
            }
            return 1
          },
        },
        border: {
          display: false,
        },
        ticks: {
          color: '#64748b',
          font: {
            family: 'Inter, system-ui, -apple-system, sans-serif',
            size: 11,
          },
          callback: function (value) {
            return formatMoney(value)
          },
          padding: 8,
        },
      },
      x: {
        grid: {
          display: false,
        },
        border: {
          display: false,
        },
        ticks: {
          color: '#64748b',
          font: {
            family: 'Inter, system-ui, -apple-system, sans-serif',
            size: 11,
          },
          padding: 8,
        },
      },
    },
  }), [])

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
          <ChartPanel
            title="Cashflow — time-phased"
            subtitle={`${buckets.length} buckets · ${buckets[0]?.bucket_date || ''} → ${buckets[buckets.length - 1]?.bucket_date || ''}`}
            scope={budget?.project_code || budget?.project}
            className="mb-4">
            <div style={{ minHeight: 320 }}>
              <Line data={data} options={options} height={320} />
            </div>
          </ChartPanel>
          <div>
            <h6 className="fw-semibold mb-2 text-dark">Cashflow List</h6>
            <TableView
              data={buckets}
              columns={columns}
              actions={actions}
              can={can}
              showSerial={false}
            />
          </div>
        </>
      )}
    </>
  )
}
