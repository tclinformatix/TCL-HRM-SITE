'use client'

import React from 'react'
import { Card, CardBody, CardHeader, Col, Row, Spinner, Collapse } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SafeChart from './SafeChart'

const AttendanceStatistics = ({
  summaryData = {},
  loading = false,
  showStats = false,
  statusChoices = [],
  selectedStatus = '',
  onStatusChange,
}) => {
  // Extract info from summaryData supporting both flat and nested schemas
  const stats = summaryData?.summary || summaryData || {}
  
  const date = summaryData?.date || ''
  const weekday = summaryData?.weekday || ''
  const isHoliday = summaryData?.is_holiday || false
  const holidayName = summaryData?.holiday_name || summaryData?.holiday_info?.name || null
  const holidayInfo = summaryData?.holiday_info || null
  
  const totalRecords = stats.total_records ?? 0
  const presentCount = stats.present_count ?? 0
  const lateCount = stats.late_count ?? 0
  const halfDayCount = stats.half_day_count ?? 0
  const onLeaveCount = stats.on_leave_count ?? 0
  const holidayCount = stats.holiday_count ?? 0
  const exchangedLeaveCount = stats.exchanged_leave_count ?? 0
  const absentCount = stats.absent_count ?? 0

  const activePresent = presentCount + lateCount + halfDayCount
  const presentRate = totalRecords > 0 ? ((activePresent / totalRecords) * 100).toFixed(0) : '0'

  const legendItems = []
  if (presentCount > 0) legendItems.push({ label: 'Present', count: presentCount, color: '#10b981' })
  if (lateCount > 0) legendItems.push({ label: 'Late', count: lateCount, color: '#f59e0b' })
  if (absentCount > 0) legendItems.push({ label: 'Absent', count: absentCount, color: '#ef4444' })
  if (halfDayCount > 0) legendItems.push({ label: 'Half Day', count: halfDayCount, color: '#06b6d4' })
  if (onLeaveCount > 0) legendItems.push({ label: 'On Leave', count: onLeaveCount, color: '#8b5cf6' })

  // Maps card identifier to backend status key from statusChoices
  const getStatusKey = (cardType) => {
    if (cardType === 'total') return ''

    const mapping = {
      present: 'present',
      late: 'late',
      halfday: 'half day',
      onleave: 'on leave',
      holiday: 'holiday',
      exchanged: 'exchanged leave',
      absent: 'absent',
    }

    const targetKey = mapping[cardType]

    if (statusChoices && statusChoices.length > 0) {
      const match = statusChoices.find((opt) => {
        const val = opt.value.toLowerCase().replace(/[^a-z0-9]/g, '')
        const target = targetKey.replace(/[^a-z0-9]/g, '')
        return val === target
      })
      if (match) return match.value
    }

    return targetKey
  }

  // Determines if a statistics card matches the current filter status
  const isCardSelected = (cardType) => {
    const key = getStatusKey(cardType)
    if (key === '') {
      return !selectedStatus
    }
    return selectedStatus && selectedStatus.toLowerCase() === key.toLowerCase()
  }

  const handleCardClick = (cardType) => {
    const key = getStatusKey(cardType)
    onStatusChange?.(key)
  }

  const hasDepartmentData = stats.department_breakdown ? (
    Array.isArray(stats.department_breakdown) 
      ? stats.department_breakdown.length > 0 
      : Object.keys(stats.department_breakdown).length > 0
  ) : false

  const hasLocationData = stats.location_breakdown ? (
    Array.isArray(stats.location_breakdown) 
      ? stats.location_breakdown.length > 0 
      : Object.keys(stats.location_breakdown).length > 0
  ) : false

  const getStatusDistributionChartConfig = () => {
    const labels = []
    const chartData = []
    const colors = []
    const borderColors = []

    if (presentCount > 0) {
      labels.push('Present')
      chartData.push(presentCount)
      colors.push('rgba(16, 185, 129, 0.85)') // Emerald
      borderColors.push('#10b981')
    }
    if (lateCount > 0) {
      labels.push('Late')
      chartData.push(lateCount)
      colors.push('rgba(245, 158, 11, 0.85)') // Amber
      borderColors.push('#f59e0b')
    }
    if (absentCount > 0) {
      labels.push('Absent')
      chartData.push(absentCount)
      colors.push('rgba(239, 68, 68, 0.85)') // Red
      borderColors.push('#ef4444')
    }
    if (halfDayCount > 0) {
      labels.push('Half Day')
      chartData.push(halfDayCount)
      colors.push('rgba(6, 182, 212, 0.85)') // Cyan
      borderColors.push('#06b6d4')
    }
    if (onLeaveCount > 0) {
      labels.push('On Leave')
      chartData.push(onLeaveCount)
      colors.push('rgba(139, 92, 246, 0.85)') // Violet
      borderColors.push('#8b5cf6')
    }

    // Fallback if all counts are 0
    if (chartData.length === 0) {
      labels.push('No Data')
      chartData.push(1)
      colors.push('rgba(226, 232, 240, 0.8)') // Slate-200
      borderColors.push('#cbd5e1')
    }

    return {
      data: {
        labels: labels,
        datasets: [
          {
            data: chartData,
            backgroundColor: colors,
            borderColor: borderColors,
            borderWidth: 2,
            hoverOffset: 6,
          },
        ],
      },
      options: {
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            backgroundColor: '#1e293b',
            titleColor: '#ffffff',
            bodyColor: '#e2e8f0',
            titleFont: {
              family: 'Inter, system-ui, sans-serif',
              size: 12,
              weight: '600'
            },
            bodyFont: {
              family: 'Inter, system-ui, sans-serif',
              size: 11
            },
            padding: 10,
            cornerRadius: 6,
            displayColors: true,
            callbacks: {
              label: function (context) {
                const label = context.label || ''
                const value = context.parsed
                const total = context.dataset.data.reduce((a, b) => a + b, 0)
                const percentage = total > 0 ? (value / total) * 100 : 0
                if (label === 'No Data') return ' No attendance records'
                return ` ${label}: ${value} (${percentage.toFixed(0)}%)`
              },
            },
          },
        },
        cutout: '72%',
        responsive: true,
        maintainAspectRatio: false,
      },
    }
  }

  const getDepartmentChartConfig = () => {
    const breakdownObj = stats.department_breakdown || {}
    const labels = []
    const presentData = []
    const absentData = []
    const totalData = []
    let isDetailed = false

    if (Array.isArray(breakdownObj)) {
      breakdownObj.forEach((item) => {
        if (!item) return
        const name = item.name || item.department_name || item.label || 'Unknown'
        labels.push(name)
        
        if (
          'present_count' in item || 'present' in item || 
          'absent_count' in item || 'absent' in item
        ) {
          isDetailed = true
          const present = Number(item.present_count ?? item.present ?? 0)
          const late = Number(item.late_count ?? item.late ?? 0)
          const halfDay = Number(item.half_day_count ?? item.half_day ?? 0)
          const absent = Number(item.absent_count ?? item.absent ?? 0)
          
          presentData.push(present + late + halfDay)
          absentData.push(absent)
        } else {
          totalData.push(Number(item.total ?? item.count ?? item.value ?? 0))
        }
      })
    } else if (breakdownObj && typeof breakdownObj === 'object') {
      Object.entries(breakdownObj).forEach(([key, value]) => {
        labels.push(key)
        if (value && typeof value === 'object') {
          isDetailed = true
          const present = Number(value.present || value.present_count || value.present_days || 0)
          const late = Number(value.late || value.late_count || value.late_days || 0)
          const halfDay = Number(value.half_day || value.half_day_count || value.half_days || 0)
          const absent = Number(value.absent || value.absent_count || value.absent_days || 0)
          
          presentData.push(present + late + halfDay)
          absentData.push(absent)
        } else {
          totalData.push(Number(value || 0))
        }
      })
    }

    const datasets = []
    if (isDetailed) {
      datasets.push(
        {
          label: 'Present',
          data: presentData,
          backgroundColor: 'rgba(16, 185, 129, 0.85)', // Emerald
          borderColor: '#10b981',
          borderWidth: 1,
          borderRadius: { topLeft: 4, topRight: 4 },
        },
        {
          label: 'Absent',
          data: absentData,
          backgroundColor: 'rgba(239, 68, 68, 0.85)', // Red
          borderColor: '#ef4444',
          borderWidth: 1,
          borderRadius: { topLeft: 4, topRight: 4 },
        }
      )
    } else {
      datasets.push({
        label: 'Count',
        data: totalData,
        backgroundColor: 'rgba(59, 130, 246, 0.85)', // Blue
        borderColor: '#3b82f6',
        borderWidth: 1,
        borderRadius: { topLeft: 4, topRight: 4 },
      })
    }

    return {
      data: {
        labels,
        datasets,
      },
      options: {
        plugins: {
          legend: {
            display: isDetailed,
            position: 'top',
            labels: {
              boxWidth: 8,
              boxHeight: 8,
              usePointStyle: true,
              pointStyle: 'circle',
              font: {
                family: 'Inter, system-ui, sans-serif',
                size: 11
              },
              color: '#475569'
            }
          },
          tooltip: {
            backgroundColor: '#1e293b',
            titleColor: '#ffffff',
            bodyColor: '#e2e8f0',
            titleFont: {
              family: 'Inter, system-ui, sans-serif',
              size: 12,
              weight: '600'
            },
            bodyFont: {
              family: 'Inter, system-ui, sans-serif',
              size: 11
            },
            padding: 10,
            cornerRadius: 6,
            displayColors: true
          }
        },
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            stacked: isDetailed,
            grid: {
              display: false
            },
            ticks: {
              font: {
                family: 'Inter, system-ui, sans-serif',
                size: 10
              },
              color: '#64748b'
            }
          },
          y: {
            stacked: isDetailed,
            beginAtZero: true,
            grid: {
              color: 'rgba(148, 163, 184, 0.08)',
              drawBorder: false
            },
            ticks: {
              precision: 0,
              font: {
                family: 'Inter, system-ui, sans-serif',
                size: 10
              },
              color: '#64748b'
            }
          }
        }
      }
    }
  }

  const getLocationChartConfig = () => {
    const breakdownObj = stats.location_breakdown || {}
    const labels = []
    const presentData = []
    const absentData = []
    const totalData = []
    let isDetailed = false

    if (Array.isArray(breakdownObj)) {
      breakdownObj.forEach((item) => {
        if (!item) return
        const name = item.name || item.location_name || item.location || item.label || 'Unknown'
        labels.push(name)
        
        if (
          'present_count' in item || 'present' in item || 
          'absent_count' in item || 'absent' in item
        ) {
          isDetailed = true
          const present = Number(item.present_count ?? item.present ?? 0)
          const late = Number(item.late_count ?? item.late ?? 0)
          const halfDay = Number(item.half_day_count ?? item.half_day ?? 0)
          const absent = Number(item.absent_count ?? item.absent ?? 0)
          
          presentData.push(present + late + halfDay)
          absentData.push(absent)
        } else {
          totalData.push(Number(item.total ?? item.count ?? item.value ?? 0))
        }
      })
    } else if (breakdownObj && typeof breakdownObj === 'object') {
      Object.entries(breakdownObj).forEach(([key, value]) => {
        labels.push(key)
        if (value && typeof value === 'object') {
          isDetailed = true
          const present = Number(value.present || value.present_count || value.present_days || 0)
          const late = Number(value.late || value.late_count || value.late_days || 0)
          const halfDay = Number(value.half_day || value.half_day_count || value.half_days || 0)
          const absent = Number(value.absent || value.absent_count || value.absent_days || 0)
          
          presentData.push(present + late + halfDay)
          absentData.push(absent)
        } else {
          totalData.push(Number(value || 0))
        }
      })
    }

    const datasets = []
    if (isDetailed) {
      datasets.push(
        {
          label: 'Present',
          data: presentData,
          backgroundColor: 'rgba(16, 185, 129, 0.85)', // Emerald
          borderColor: '#10b981',
          borderWidth: 1,
          borderRadius: { topLeft: 4, topRight: 4 },
        },
        {
          label: 'Absent',
          data: absentData,
          backgroundColor: 'rgba(239, 68, 68, 0.85)', // Red
          borderColor: '#ef4444',
          borderWidth: 1,
          borderRadius: { topLeft: 4, topRight: 4 },
        }
      )
    } else {
      datasets.push({
        label: 'Count',
        data: totalData,
        backgroundColor: 'rgba(6, 182, 212, 0.85)', // Cyan
        borderColor: '#06b6d4',
        borderWidth: 1,
        borderRadius: { topLeft: 4, topRight: 4 },
      })
    }

    return {
      data: {
        labels,
        datasets,
      },
      options: {
        plugins: {
          legend: {
            display: isDetailed,
            position: 'top',
            labels: {
              boxWidth: 8,
              boxHeight: 8,
              usePointStyle: true,
              pointStyle: 'circle',
              font: {
                family: 'Inter, system-ui, sans-serif',
                size: 11
              },
              color: '#475569'
            }
          },
          tooltip: {
            backgroundColor: '#1e293b',
            titleColor: '#ffffff',
            bodyColor: '#e2e8f0',
            titleFont: {
              family: 'Inter, system-ui, sans-serif',
              size: 12,
              weight: '600'
            },
            bodyFont: {
              family: 'Inter, system-ui, sans-serif',
              size: 11
            },
            padding: 10,
            cornerRadius: 6,
            displayColors: true
          }
        },
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            stacked: isDetailed,
            grid: {
              display: false
            },
            ticks: {
              font: {
                family: 'Inter, system-ui, sans-serif',
                size: 10
              },
              color: '#64748b'
            }
          },
          y: {
            stacked: isDetailed,
            beginAtZero: true,
            grid: {
              color: 'rgba(148, 163, 184, 0.08)',
              drawBorder: false
            },
            ticks: {
              precision: 0,
              font: {
                family: 'Inter, system-ui, sans-serif',
                size: 10
              },
              color: '#64748b'
            }
          }
        }
      }
    }
  }

  return (
    <Collapse in={showStats}>
      <div className="mb-4 animate__animated animate__fadeIn">
        {/* Style block for self-contained theme colors, click effects, and active state styles */}
        <style>{`
          .card-stat-widget {
              background: #ffffff !important;
              border: 1px solid rgba(148, 163, 184, 0.15) !important;
              border-radius: 10px !important;
              transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
              position: relative;
              overflow: hidden;
          }
          .card-stat-widget::before {
              content: '';
              position: absolute;
              top: 0;
              left: 0;
              height: 100%;
              width: 3px;
              transition: all 0.3s ease;
          }

          /* Dark Theme Overrides */
          html[data-bs-theme="dark"] .card-stat-widget {
              background: linear-gradient(135deg, rgba(30, 41, 59, 0.45) 0%, rgba(15, 23, 42, 0.45) 100%) !important;
              backdrop-filter: blur(12px);
              -webkit-backdrop-filter: blur(12px);
              border: 1px solid rgba(255, 255, 255, 0.05) !important;
          }

          /* Total Records */
          .card-stat-records::before {
              background: #5d78ff;
          }
          .card-stat-records .avatar-sm {
              background-color: rgba(93, 120, 255, 0.08) !important;
              color: #5d78ff !important;
          }
          .card-stat-active-records {
              border-color: rgba(93, 120, 255, 0.45) !important;
              background-color: rgba(93, 120, 255, 0.03) !important;
              box-shadow: 0 8px 25px rgba(93, 120, 255, 0.1) !important;
          }
          html[data-bs-theme="dark"] .card-stat-active-records {
              background: linear-gradient(135deg, rgba(93, 120, 255, 0.08) 0%, rgba(15, 23, 42, 0.6) 100%) !important;
              box-shadow: 0 8px 25px rgba(93, 120, 255, 0.2) !important;
          }

          /* Present */
          .card-stat-present::before {
              background: #10b981;
          }
          .card-stat-present .avatar-sm {
              background-color: rgba(16, 185, 129, 0.08) !important;
              color: #10b981 !important;
          }
          .card-stat-active-present {
              border-color: rgba(16, 185, 129, 0.45) !important;
              background-color: rgba(16, 185, 129, 0.03) !important;
              box-shadow: 0 8px 25px rgba(16, 185, 129, 0.1) !important;
          }
          html[data-bs-theme="dark"] .card-stat-active-present {
              background: linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(15, 23, 42, 0.6) 100%) !important;
              box-shadow: 0 8px 25px rgba(16, 185, 129, 0.2) !important;
          }

          /* Late */
          .card-stat-late::before {
              background: #f59e0b;
          }
          .card-stat-late .avatar-sm {
              background-color: rgba(245, 158, 11, 0.08) !important;
              color: #f59e0b !important;
          }
          .card-stat-active-late {
              border-color: rgba(245, 158, 11, 0.45) !important;
              background-color: rgba(245, 158, 11, 0.03) !important;
              box-shadow: 0 8px 25px rgba(245, 158, 11, 0.1) !important;
          }
          html[data-bs-theme="dark"] .card-stat-active-late {
              background: linear-gradient(135deg, rgba(245, 158, 11, 0.08) 0%, rgba(15, 23, 42, 0.6) 100%) !important;
              box-shadow: 0 8px 25px rgba(245, 158, 11, 0.2) !important;
          }

          /* Half Day */
          .card-stat-halfday::before {
              background: #06b6d4;
          }
          .card-stat-halfday .avatar-sm {
              background-color: rgba(6, 182, 212, 0.08) !important;
              color: #06b6d4 !important;
          }
          .card-stat-active-halfday {
              border-color: rgba(6, 182, 212, 0.45) !important;
              background-color: rgba(6, 182, 212, 0.03) !important;
              box-shadow: 0 8px 25px rgba(6, 182, 212, 0.1) !important;
          }
          html[data-bs-theme="dark"] .card-stat-active-halfday {
              background: linear-gradient(135deg, rgba(6, 182, 212, 0.08) 0%, rgba(15, 23, 42, 0.6) 100%) !important;
              box-shadow: 0 8px 25px rgba(6, 182, 212, 0.2) !important;
          }

          /* On Leave */
          .card-stat-onleave::before {
              background: #8b5cf6;
          }
          .card-stat-onleave .avatar-sm {
              background-color: rgba(139, 92, 246, 0.08) !important;
              color: #8b5cf6 !important;
          }
          .card-stat-active-onleave {
              border-color: rgba(139, 92, 246, 0.45) !important;
              background-color: rgba(139, 92, 246, 0.03) !important;
              box-shadow: 0 8px 25px rgba(139, 92, 246, 0.1) !important;
          }
          html[data-bs-theme="dark"] .card-stat-active-onleave {
              background: linear-gradient(135deg, rgba(139, 92, 246, 0.08) 0%, rgba(15, 23, 42, 0.6) 100%) !important;
              box-shadow: 0 8px 25px rgba(139, 92, 246, 0.2) !important;
          }

          /* Holiday */
          .card-stat-holiday::before {
              background: #f97316;
          }
          .card-stat-holiday .avatar-sm {
              background-color: rgba(249, 115, 22, 0.08) !important;
              color: #f97316 !important;
          }
          .card-stat-active-holiday {
              border-color: rgba(249, 115, 22, 0.45) !important;
              background-color: rgba(249, 115, 22, 0.03) !important;
              box-shadow: 0 8px 25px rgba(249, 115, 22, 0.1) !important;
          }
          html[data-bs-theme="dark"] .card-stat-active-holiday {
              background: linear-gradient(135deg, rgba(249, 115, 22, 0.08) 0%, rgba(15, 23, 42, 0.6) 100%) !important;
              box-shadow: 0 8px 25px rgba(249, 115, 22, 0.2) !important;
          }

          /* Exchanged */
          .card-stat-exchanged::before {
              background: #4a5358;
          }
          .card-stat-exchanged .avatar-sm {
              background-color: rgba(74, 83, 88, 0.08) !important;
              color: #4a5358 !important;
          }
          .card-stat-active-exchanged {
              border-color: rgba(74, 83, 88, 0.45) !important;
              background-color: rgba(74, 83, 88, 0.03) !important;
              box-shadow: 0 8px 25px rgba(74, 83, 88, 0.1) !important;
          }
          html[data-bs-theme="dark"] .card-stat-active-exchanged {
              background: linear-gradient(135deg, rgba(74, 83, 88, 0.08) 0%, rgba(15, 23, 42, 0.6) 100%) !important;
              box-shadow: 0 8px 25px rgba(74, 83, 88, 0.2) !important;
          }

          /* Absent */
          .card-stat-absent::before {
              background: #ef4444;
          }
          .card-stat-absent .avatar-sm {
              background-color: rgba(239, 68, 68, 0.08) !important;
              color: #ef4444 !important;
          }
          .card-stat-active-absent {
              border-color: rgba(239, 68, 68, 0.45) !important;
              background-color: rgba(239, 68, 68, 0.03) !important;
              box-shadow: 0 8px 25px rgba(239, 68, 68, 0.1) !important;
          }
          html[data-bs-theme="dark"] .card-stat-active-absent {
              background: linear-gradient(135deg, rgba(239, 68, 68, 0.08) 0%, rgba(15, 23, 42, 0.6) 100%) !important;
              box-shadow: 0 8px 25px rgba(239, 68, 68, 0.2) !important;
          }

          .stat-card-clickable {
              cursor: pointer;
              transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
              user-select: none;
          }
          .stat-card-clickable:hover {
              transform: translateY(-4px) scale(1.02);
              box-shadow: 0 12px 30px rgba(0, 0, 0, 0.08) !important;
          }
          html[data-bs-theme="dark"] .stat-card-clickable:hover {
              border-color: rgba(255, 255, 255, 0.12) !important;
              box-shadow: 0 12px 30px rgba(0, 0, 0, 0.25) !important;
          }
          .stat-card-clickable:hover .avatar-sm {
              transform: scale(1.1);
          }
          .card-stat-active-records::before,
          .card-stat-active-present::before,
          .card-stat-active-late::before,
          .card-stat-active-halfday::before,
          .card-stat-active-onleave::before,
          .card-stat-active-holiday::before,
          .card-stat-active-exchanged::before,
          .card-stat-active-absent::before {
              width: 5px;
          }
        `}</style>


        <Row className="g-3 align-items-stretch">
          {/* Status Distribution Pie/Doughnut Chart */}
          <Col xs={12} lg={5} xl={4}>
            <Card className="shadow-sm border border-light h-100 mb-0">
              <CardHeader className="bg-white border-bottom border-light py-2 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:chart-pie-broken" className="text-primary fs-18" />
                <h6 className="mb-0 fw-semibold text-dark fs-14">Status Distribution</h6>
              </CardHeader>
              <CardBody className="p-3 d-flex flex-column justify-content-between" style={{ minHeight: '330px' }}>
                <div className="position-relative d-flex align-items-center justify-content-center" style={{ height: '240px' }}>
                  <SafeChart chartConfig={getStatusDistributionChartConfig()} type="doughnut" height={240} />
                  <div className="position-absolute text-center pointer-events-none" style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 10 }}>
                    <span className="text-muted d-block uppercase fw-semibold tracking-wider" style={{ fontSize: '10px' }}>Present Rate</span>
                    <span className="fw-bold text-dark" style={{ fontSize: '26px', lineHeight: '1.2' }}>{presentRate}%</span>
                  </div>
                </div>

                <div className="mt-2 pt-2 border-top border-light">
                  <div className="d-flex flex-wrap align-items-center justify-content-center gap-2">
                    {legendItems.map((item, idx) => (
                      <div key={idx} className="d-flex align-items-center" style={{ fontSize: '11px' }}>
                        <span className="rounded-circle d-inline-block me-1" style={{ width: '6px', height: '6px', backgroundColor: item.color }}></span>
                        <span className="text-muted me-1">{item.label}</span>
                        <span className="fw-bold text-dark me-1">{item.count}</span>
                        <span className="text-muted">({totalRecords > 0 ? ((item.count / totalRecords) * 100).toFixed(0) : 0}%)</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Statistics Grid */}
          <Col xs={12} lg={7} xl={8}>
            <Row className="g-3 row-cols-2 row-cols-sm-4 h-100 align-content-start">
              {/* Total Records */}
              <Col>
                <Card
                  className={`card-stat-records card-stat-widget stat-card-clickable h-100 mb-0 ${
                    isCardSelected('total') ? 'card-stat-active-records' : 'shadow-sm'
                  }`}
                  onClick={() => handleCardClick('total')}
                >
                  <CardBody className="p-3 d-flex flex-column justify-content-between h-100">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <span className="text-muted fw-semibold fs-12 text-truncate">Total Records</span>
                      <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '32px', height: '32px', transition: 'all 0.3s ease' }}>
                        <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-18" />
                      </div>
                    </div>
                    <h3 className="fw-bold mb-0 mt-1">
                      {loading ? <Spinner animation="border" size="sm" /> : totalRecords}
                    </h3>
                  </CardBody>
                </Card>
              </Col>

              {/* Present */}
              <Col>
                <Card
                  className={`card-stat-present card-stat-widget stat-card-clickable h-100 mb-0 ${
                    isCardSelected('present') ? 'card-stat-active-present' : 'shadow-sm'
                  }`}
                  onClick={() => handleCardClick('present')}
                >
                  <CardBody className="p-3 d-flex flex-column justify-content-between h-100">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <span className="text-muted fw-semibold fs-12 text-truncate">Present</span>
                      <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '32px', height: '32px', transition: 'all 0.3s ease' }}>
                        <IconifyIcon icon="solar:check-circle-broken" className="fs-18" />
                      </div>
                    </div>
                    <h3 className="fw-bold mb-0 mt-1">
                      {loading ? <Spinner animation="border" size="sm" /> : presentCount}
                    </h3>
                  </CardBody>
                </Card>
              </Col>

              {/* Late */}
              <Col>
                <Card
                  className={`card-stat-late card-stat-widget stat-card-clickable h-100 mb-0 ${
                    isCardSelected('late') ? 'card-stat-active-late' : 'shadow-sm'
                  }`}
                  onClick={() => handleCardClick('late')}
                >
                  <CardBody className="p-3 d-flex flex-column justify-content-between h-100">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <span className="text-muted fw-semibold fs-12 text-truncate">Late</span>
                      <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '32px', height: '32px', transition: 'all 0.3s ease' }}>
                        <IconifyIcon icon="solar:clock-circle-broken" className="fs-18" />
                      </div>
                    </div>
                    <h3 className="fw-bold mb-0 mt-1">
                      {loading ? <Spinner animation="border" size="sm" /> : lateCount}
                    </h3>
                  </CardBody>
                </Card>
              </Col>

              {/* Half Day */}
              <Col>
                <Card
                  className={`card-stat-halfday card-stat-widget stat-card-clickable h-100 mb-0 ${
                    isCardSelected('halfday') ? 'card-stat-active-halfday' : 'shadow-sm'
                  }`}
                  onClick={() => handleCardClick('halfday')}
                >
                  <CardBody className="p-3 d-flex flex-column justify-content-between h-100">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <span className="text-muted fw-semibold fs-12 text-truncate">Half Day</span>
                      <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '32px', height: '32px', transition: 'all 0.3s ease' }}>
                        <IconifyIcon icon="solar:clock-circle-broken" className="fs-18" />
                      </div>
                    </div>
                    <h3 className="fw-bold mb-0 mt-1">
                      {loading ? <Spinner animation="border" size="sm" /> : halfDayCount}
                    </h3>
                  </CardBody>
                </Card>
              </Col>

              {/* On Leave */}
              <Col>
                <Card
                  className={`card-stat-onleave card-stat-widget stat-card-clickable h-100 mb-0 ${
                    isCardSelected('onleave') ? 'card-stat-active-onleave' : 'shadow-sm'
                  }`}
                  onClick={() => handleCardClick('onleave')}
                >
                  <CardBody className="p-3 d-flex flex-column justify-content-between h-100">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <span className="text-muted fw-semibold fs-12 text-truncate">On Leave</span>
                      <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '32px', height: '32px', transition: 'all 0.3s ease' }}>
                        <IconifyIcon icon="solar:calendar-broken" className="fs-18" />
                      </div>
                    </div>
                    <h3 className="fw-bold mb-0 mt-1">
                      {loading ? <Spinner animation="border" size="sm" /> : onLeaveCount}
                    </h3>
                  </CardBody>
                </Card>
              </Col>

              {/* Holiday */}
              <Col>
                <Card
                  className={`card-stat-holiday card-stat-widget stat-card-clickable h-100 mb-0 ${
                    isCardSelected('holiday') ? 'card-stat-active-holiday' : 'shadow-sm'
                  }`}
                  onClick={() => handleCardClick('holiday')}
                >
                  <CardBody className="p-3 d-flex flex-column justify-content-between h-100">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <span className="text-muted fw-semibold fs-12 text-truncate">Holiday</span>
                      <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '32px', height: '32px', transition: 'all 0.3s ease' }}>
                        <IconifyIcon icon="solar:sun-fog-broken" className="fs-18" />
                      </div>
                    </div>
                    <h3 className="fw-bold mb-0 mt-1">
                      {loading ? <Spinner animation="border" size="sm" /> : holidayCount}
                    </h3>
                  </CardBody>
                </Card>
              </Col>

              {/* Exchanged Leave */}
              <Col>
                <Card
                  className={`card-stat-exchanged card-stat-widget stat-card-clickable h-100 mb-0 ${
                    isCardSelected('exchanged') ? 'card-stat-active-exchanged' : 'shadow-sm'
                  }`}
                  onClick={() => handleCardClick('exchanged')}
                >
                  <CardBody className="p-3 d-flex flex-column justify-content-between h-100">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <span className="text-muted fw-semibold fs-12 text-truncate">Exchanged</span>
                      <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '32px', height: '32px', transition: 'all 0.3s ease' }}>
                        <IconifyIcon icon="solar:refresh-broken" className="fs-18" />
                      </div>
                    </div>
                    <h3 className="fw-bold mb-0 mt-1">
                      {loading ? <Spinner animation="border" size="sm" /> : exchangedLeaveCount}
                    </h3>
                  </CardBody>
                </Card>
              </Col>

              {/* Absent */}
              <Col>
                <Card
                  className={`card-stat-absent card-stat-widget stat-card-clickable h-100 mb-0 ${
                    isCardSelected('absent') ? 'card-stat-active-absent' : 'shadow-sm'
                  }`}
                  onClick={() => handleCardClick('absent')}
                >
                  <CardBody className="p-3 d-flex flex-column justify-content-between h-100">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <span className="text-muted fw-semibold fs-12 text-truncate">Absent</span>
                      <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '32px', height: '32px', transition: 'all 0.3s ease' }}>
                        <IconifyIcon icon="solar:close-circle-broken" className="fs-18" />
                      </div>
                    </div>
                    <h3 className="fw-bold mb-0 mt-1">
                      {loading ? <Spinner animation="border" size="sm" /> : absentCount}
                    </h3>
                  </CardBody>
                </Card>
              </Col>
            </Row>
          </Col>
        </Row>
      </div>
    </Collapse>
  )
}

export default AttendanceStatistics
