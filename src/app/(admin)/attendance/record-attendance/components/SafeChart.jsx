'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { Doughnut, Bar, PolarArea } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  Legend,
  LinearScale,
  PointElement,
  RadialLinearScale,
  Title,
  Tooltip,
} from 'chart.js'

// Registration lives with the only component that renders a Chart.js chart.
// It used to sit in the attendance records page, which imports this component
// only indirectly (page -> EmployeeReportModal -> SafeChart) — so deleting the
// page's own unused chart code would have taken the registration with it and
// broken the employee report's chart with no error anywhere.
ChartJS.register(
  CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend,
  ArcElement, RadialLinearScale, PointElement,
)

const SafeChart = ({ chartConfig, type, height = 350 }) => {
  const chartRef = useRef(null)
  const [chartReady, setChartReady] = useState(false)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        if (!chartConfig || !chartConfig.data || !chartConfig.options) {
          throw new Error('Invalid chart configuration')
        }
        setChartReady(true)
        setHasError(false)
      } catch (error) {
        setHasError(true)
        setChartReady(false)
      }
    }, 200)

    return () => clearTimeout(timer)
  }, [chartConfig])

  if (hasError) {
    return (
      <div className="d-flex align-items-center justify-content-center flex-column" style={{ height: `${height}px` }}>
        <IconifyIcon icon="solar:chart-broken" className="fs-48 text-muted mb-2" />
        <p className="text-muted mb-1">Chart Data Error</p>
        <small className="text-muted">Unable to display chart with current data</small>
      </div>
    )
  }

  if (!chartReady) {
    return (
      <div className="d-flex align-items-center justify-content-center" style={{ height: `${height}px` }}>
        <div className="text-center">
          <Spinner animation="border" variant="primary" size="sm" />
          <p className="mt-2 mb-0 text-muted">Preparing chart...</p>
        </div>
      </div>
    )
  }

  try {
    const ChartComponent = type === 'doughnut' ? Doughnut : type === 'bar' ? Bar : PolarArea

    return (
      <div style={{ width: '100%', height: `${height}px` }}>
        <ChartComponent
          ref={chartRef}
          data={chartConfig.data}
          options={{
            ...chartConfig.options,
            maintainAspectRatio: false,
            responsive: true,
          }}
          height={height}
        />
      </div>
    )
  } catch (error) {
    return (
      <div className="d-flex align-items-center justify-content-center flex-column" style={{ height: `${height}px` }}>
        <IconifyIcon icon="solar:chart-broken" className="fs-48 text-muted mb-2" />
        <p className="text-muted mb-1">Rendering Error</p>
        <small className="text-muted">{error.message}</small>
      </div>
    )
  }
}

export default SafeChart
