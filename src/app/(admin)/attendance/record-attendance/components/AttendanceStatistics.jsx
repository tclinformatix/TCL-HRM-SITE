'use client'

import React from 'react'
import { Card, CardBody, CardHeader, Col, Row, Spinner, Collapse, Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SafeChart from './SafeChart'

const AttendanceStatistics = ({
  summaryData = {},
  loading = false,
  showStats = false,
  onClose,
  statusChoices = [],
  selectedStatus = '',
  onStatusChange,
}) => {
  const [activeTab, setActiveTab] = React.useState('overview')
  // Dynamic theme colors synced with global Bootstrap CSS variables
  const [themeColors, setThemeColors] = React.useState({
    present: '#2d8e57',
    late: '#c35e1c',
    absent: '#bd3535',
    halfDay: '#1592a0',
    onLeave: '#9035e3',
    holiday: '#604ae3',
    exchangedLeave: '#323a46',
  })

  React.useEffect(() => {
    const root = document.documentElement
    const updateColors = () => {
      const computed = window.getComputedStyle(root)
      setThemeColors({
        present: computed.getPropertyValue('--bs-success').trim() || '#2d8e57',
        late: computed.getPropertyValue('--bs-warning').trim() || '#c35e1c',
        absent: computed.getPropertyValue('--bs-danger').trim() || '#bd3535',
        halfDay: computed.getPropertyValue('--bs-info').trim() || '#1592a0',
        onLeave: computed.getPropertyValue('--bs-secondary').trim() || '#9035e3',
        holiday: computed.getPropertyValue('--bs-primary').trim() || '#604ae3',
        exchangedLeave: computed.getPropertyValue('--bs-dark').trim() || '#323a46',
      })
    }

    const observer = new MutationObserver(updateColors)
    observer.observe(root, { attributes: true, attributeFilter: ['data-bs-theme'] })
    updateColors()

    return () => observer.disconnect()
  }, [])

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
  if (presentCount > 0) legendItems.push({ label: 'Present', count: presentCount, color: themeColors.present })
  if (lateCount > 0) legendItems.push({ label: 'Late', count: lateCount, color: themeColors.late })
  if (absentCount > 0) legendItems.push({ label: 'Absent', count: absentCount, color: themeColors.absent })
  if (halfDayCount > 0) legendItems.push({ label: 'Half Day', count: halfDayCount, color: themeColors.halfDay })
  if (onLeaveCount > 0) legendItems.push({ label: 'On Leave', count: onLeaveCount, color: themeColors.onLeave })
  if (holidayCount > 0) legendItems.push({ label: 'Holiday', count: holidayCount, color: themeColors.holiday })
  if (exchangedLeaveCount > 0) legendItems.push({ label: 'Exchanged Leave', count: exchangedLeaveCount, color: themeColors.exchangedLeave })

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
      colors.push(themeColors.present)
      borderColors.push(themeColors.present)
    }
    if (lateCount > 0) {
      labels.push('Late')
      chartData.push(lateCount)
      colors.push(themeColors.late)
      borderColors.push(themeColors.late)
    }
    if (absentCount > 0) {
      labels.push('Absent')
      chartData.push(absentCount)
      colors.push(themeColors.absent)
      borderColors.push(themeColors.absent)
    }
    if (halfDayCount > 0) {
      labels.push('Half Day')
      chartData.push(halfDayCount)
      colors.push(themeColors.halfDay)
      borderColors.push(themeColors.halfDay)
    }
    if (onLeaveCount > 0) {
      labels.push('On Leave')
      chartData.push(onLeaveCount)
      colors.push(themeColors.onLeave)
      borderColors.push(themeColors.onLeave)
    }
    if (holidayCount > 0) {
      labels.push('Holiday')
      chartData.push(holidayCount)
      colors.push(themeColors.holiday)
      borderColors.push(themeColors.holiday)
    }
    if (exchangedLeaveCount > 0) {
      labels.push('Exchanged Leave')
      chartData.push(exchangedLeaveCount)
      colors.push(themeColors.exchangedLeave)
      borderColors.push(themeColors.exchangedLeave)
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
          backgroundColor: themeColors.present,
          borderColor: themeColors.present,
          borderWidth: 1,
          borderRadius: { topLeft: 4, topRight: 4 },
        },
        {
          label: 'Absent',
          data: absentData,
          backgroundColor: themeColors.absent,
          borderColor: themeColors.absent,
          borderWidth: 1,
          borderRadius: { topLeft: 4, topRight: 4 },
        }
      )
    } else {
      datasets.push({
        label: 'Count',
        data: totalData,
        backgroundColor: themeColors.halfDay || '#3b82f6',
        borderColor: themeColors.halfDay || '#3b82f6',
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
          backgroundColor: themeColors.present,
          borderColor: themeColors.present,
          borderWidth: 1,
          borderRadius: { topLeft: 4, topRight: 4 },
        },
        {
          label: 'Absent',
          data: absentData,
          backgroundColor: themeColors.absent,
          borderColor: themeColors.absent,
          borderWidth: 1,
          borderRadius: { topLeft: 4, topRight: 4 },
        }
      )
    } else {
      datasets.push({
        label: 'Count',
        data: totalData,
        backgroundColor: themeColors.halfDay || '#06b6d4',
        borderColor: themeColors.halfDay || '#06b6d4',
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
      <div className="mb-3 animate__animated animate__fadeIn">
        {/* Style block for theme colors, interactive states, and active card filters */}
        <style>{`
          .card-stat-widget {
              background: var(--bs-card-bg, #ffffff) !important;
              border: 1px solid var(--bs-border-color-translucent, rgba(148, 163, 184, 0.15)) !important;
              border-radius: 8px !important;
              transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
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
              background: rgba(30, 41, 59, 0.45) !important;
              backdrop-filter: blur(10px);
              -webkit-backdrop-filter: blur(10px);
              border: 1px solid rgba(255, 255, 255, 0.07) !important;
          }

          /* Total Records */
          .card-stat-records::before {
              background: #5d78ff;
          }
          .card-stat-records .avatar-sm {
              background-color: rgba(93, 120, 255, 0.1) !important;
              color: #5d78ff !important;
          }
          .card-stat-active-records {
              border-color: rgba(93, 120, 255, 0.5) !important;
              background-color: rgba(93, 120, 255, 0.04) !important;
              box-shadow: 0 4px 15px rgba(93, 120, 255, 0.12) !important;
          }
          html[data-bs-theme="dark"] .card-stat-active-records {
              background: linear-gradient(135deg, rgba(93, 120, 255, 0.12) 0%, rgba(15, 23, 42, 0.6) 100%) !important;
              box-shadow: 0 4px 15px rgba(93, 120, 255, 0.2) !important;
          }

          /* Present */
          .card-stat-present::before {
              background: var(--bs-success);
          }
          .card-stat-present .avatar-sm {
              background-color: var(--bs-success-bg-subtle) !important;
              color: var(--bs-success) !important;
          }
          .card-stat-active-present {
              border-color: var(--bs-success) !important;
              background-color: var(--bs-success-bg-subtle) !important;
              box-shadow: 0 4px 15px rgba(var(--bs-success-rgb), 0.15) !important;
          }
          html[data-bs-theme="dark"] .card-stat-active-present {
              background: linear-gradient(135deg, rgba(var(--bs-success-rgb), 0.15) 0%, rgba(15, 23, 42, 0.6) 100%) !important;
              box-shadow: 0 4px 15px rgba(var(--bs-success-rgb), 0.25) !important;
          }

          /* Late */
          .card-stat-late::before {
              background: var(--bs-warning);
          }
          .card-stat-late .avatar-sm {
              background-color: var(--bs-warning-bg-subtle) !important;
              color: var(--bs-warning) !important;
          }
          .card-stat-active-late {
              border-color: var(--bs-warning) !important;
              background-color: var(--bs-warning-bg-subtle) !important;
              box-shadow: 0 4px 15px rgba(var(--bs-warning-rgb), 0.15) !important;
          }
          html[data-bs-theme="dark"] .card-stat-active-late {
              background: linear-gradient(135deg, rgba(var(--bs-warning-rgb), 0.15) 0%, rgba(15, 23, 42, 0.6) 100%) !important;
              box-shadow: 0 4px 15px rgba(var(--bs-warning-rgb), 0.25) !important;
          }

          /* Half Day */
          .card-stat-halfday::before {
              background: var(--bs-info);
          }
          .card-stat-halfday .avatar-sm {
              background-color: var(--bs-info-bg-subtle) !important;
              color: var(--bs-info) !important;
          }
          .card-stat-active-halfday {
              border-color: var(--bs-info) !important;
              background-color: var(--bs-info-bg-subtle) !important;
              box-shadow: 0 4px 15px rgba(var(--bs-info-rgb), 0.15) !important;
          }
          html[data-bs-theme="dark"] .card-stat-active-halfday {
              background: linear-gradient(135deg, rgba(var(--bs-info-rgb), 0.15) 0%, rgba(15, 23, 42, 0.6) 100%) !important;
              box-shadow: 0 4px 15px rgba(var(--bs-info-rgb), 0.25) !important;
          }

          /* On Leave */
          .card-stat-onleave::before {
              background: var(--bs-secondary);
          }
          .card-stat-onleave .avatar-sm {
              background-color: var(--bs-secondary-bg-subtle) !important;
              color: var(--bs-secondary) !important;
          }
          .card-stat-active-onleave {
              border-color: var(--bs-secondary) !important;
              background-color: var(--bs-secondary-bg-subtle) !important;
              box-shadow: 0 4px 15px rgba(var(--bs-secondary-rgb), 0.15) !important;
          }
          html[data-bs-theme="dark"] .card-stat-active-onleave {
              background: linear-gradient(135deg, rgba(var(--bs-secondary-rgb), 0.15) 0%, rgba(15, 23, 42, 0.6) 100%) !important;
              box-shadow: 0 4px 15px rgba(var(--bs-secondary-rgb), 0.25) !important;
          }

          /* Holiday */
          .card-stat-holiday::before {
              background: var(--bs-primary);
          }
          .card-stat-holiday .avatar-sm {
              background-color: var(--bs-primary-bg-subtle) !important;
              color: var(--bs-primary) !important;
          }
          .card-stat-active-holiday {
              border-color: var(--bs-primary) !important;
              background-color: var(--bs-primary-bg-subtle) !important;
              box-shadow: 0 4px 15px rgba(var(--bs-primary-rgb), 0.15) !important;
          }
          html[data-bs-theme="dark"] .card-stat-active-holiday {
              background: linear-gradient(135deg, rgba(var(--bs-primary-rgb), 0.15) 0%, rgba(15, 23, 42, 0.6) 100%) !important;
              box-shadow: 0 4px 15px rgba(var(--bs-primary-rgb), 0.25) !important;
          }

          /* Exchanged */
          .card-stat-exchanged::before {
              background: var(--bs-dark);
          }
          .card-stat-exchanged .avatar-sm {
              background-color: var(--bs-dark-bg-subtle) !important;
              color: var(--bs-dark) !important;
          }
          .card-stat-active-exchanged {
              border-color: var(--bs-dark-border-subtle) !important;
              background-color: var(--bs-dark-bg-subtle) !important;
              box-shadow: 0 4px 15px rgba(var(--bs-dark-rgb), 0.15) !important;
          }
          html[data-bs-theme="dark"] .card-stat-active-exchanged {
              background: linear-gradient(135deg, rgba(var(--bs-dark-rgb), 0.12) 0%, rgba(15, 23, 42, 0.6) 100%) !important;
              box-shadow: 0 4px 15px rgba(var(--bs-dark-rgb), 0.25) !important;
          }

          /* Absent */
          .card-stat-absent::before {
              background: var(--bs-danger);
          }
          .card-stat-absent .avatar-sm {
              background-color: var(--bs-danger-bg-subtle) !important;
              color: var(--bs-danger) !important;
          }
          .card-stat-active-absent {
              border-color: var(--bs-danger) !important;
              background-color: var(--bs-danger-bg-subtle) !important;
              box-shadow: 0 4px 15px rgba(var(--bs-danger-rgb), 0.15) !important;
          }
          html[data-bs-theme="dark"] .card-stat-active-absent {
              background: linear-gradient(135deg, rgba(var(--bs-danger-rgb), 0.15) 0%, rgba(15, 23, 42, 0.6) 100%) !important;
              box-shadow: 0 4px 15px rgba(var(--bs-danger-rgb), 0.25) !important;
          }

          .stat-card-clickable {
              cursor: pointer;
              transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
              user-select: none;
          }
          .stat-card-clickable:hover {
              transform: translateY(-2px);
              box-shadow: 0 8px 20px rgba(0, 0, 0, 0.08) !important;
          }
          html[data-bs-theme="dark"] .stat-card-clickable:hover {
              border-color: rgba(255, 255, 255, 0.16) !important;
              box-shadow: 0 8px 20px rgba(0, 0, 0, 0.3) !important;
          }
          .stat-card-clickable:hover .avatar-sm {
              transform: scale(1.08);
          }
          .card-stat-active-records::before,
          .card-stat-active-present::before,
          .card-stat-active-late::before,
          .card-stat-active-halfday::before,
          .card-stat-active-onleave::before,
          .card-stat-active-holiday::before,
          .card-stat-active-exchanged::before,
          .card-stat-active-absent::before {
              width: 4px;
          }
        `}</style>

        <Card className="border border-light-subtle shadow-sm mb-3 overflow-hidden">
          {/* Analytics Header with Title, Badges, Tabs and Close */}
          <CardHeader className="py-2.5 px-3 bg-body-tertiary border-bottom d-flex align-items-center justify-content-between flex-wrap gap-2">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <div className="avatar-xs rounded bg-primary-subtle text-primary d-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
                <IconifyIcon icon="solar:chart-square-bold-duotone" className="fs-18" />
              </div>
              <h6 className="mb-0 fw-semibold text-body-emphasis fs-14">
                Attendance Analytics Summary
              </h6>
              {date && (
                <Badge bg="secondary-subtle" className="text-secondary border border-secondary-subtle fw-normal fs-11 ms-1">
                  <IconifyIcon icon="solar:calendar-linear" className="me-1" />
                  {weekday ? `${weekday}, ` : ''}{date}
                </Badge>
              )}
              {isHoliday && (
                <Badge bg="danger-subtle" className="text-danger border border-danger-subtle fw-normal fs-11">
                  <IconifyIcon icon="solar:sun-fog-bold" className="me-1" />
                  {holidayName || 'Holiday'}
                </Badge>
              )}
              {selectedStatus && (
                <Badge bg="primary-subtle" className="text-primary border border-primary-subtle fw-normal fs-11 d-flex align-items-center gap-1">
                  <span>Filtered: <strong>{selectedStatus}</strong></span>
                  <IconifyIcon
                    icon="solar:close-circle-bold"
                    className="cursor-pointer fs-12 ms-1"
                    title="Clear filter"
                    onClick={(e) => {
                      e.stopPropagation()
                      onStatusChange?.('')
                    }}
                  />
                </Badge>
              )}
            </div>

            <div className="d-flex align-items-center gap-2">
              {(hasDepartmentData || hasLocationData) && (
                <div className="btn-group btn-group-sm" role="group">
                  <button
                    type="button"
                    className={`btn ${activeTab === 'overview' ? 'btn-primary' : 'btn-outline-secondary'} py-1 px-2.5 fs-12 d-inline-flex align-items-center gap-1`}
                    onClick={() => setActiveTab('overview')}
                  >
                    <IconifyIcon icon="solar:pie-chart-2-broken" className="fs-14" />
                    Overview
                  </button>
                  {hasDepartmentData && (
                    <button
                      type="button"
                      className={`btn ${activeTab === 'department' ? 'btn-primary' : 'btn-outline-secondary'} py-1 px-2.5 fs-12 d-inline-flex align-items-center gap-1`}
                      onClick={() => setActiveTab('department')}
                    >
                      <IconifyIcon icon="solar:buildings-broken" className="fs-14" />
                      By Department
                    </button>
                  )}
                  {hasLocationData && (
                    <button
                      type="button"
                      className={`btn ${activeTab === 'location' ? 'btn-primary' : 'btn-outline-secondary'} py-1 px-2.5 fs-12 d-inline-flex align-items-center gap-1`}
                      onClick={() => setActiveTab('location')}
                    >
                      <IconifyIcon icon="solar:map-point-broken" className="fs-14" />
                      By Location
                    </button>
                  )}
                </div>
              )}

              {onClose && (
                <button
                  type="button"
                  className="btn btn-sm btn-link text-muted p-1 d-flex align-items-center justify-content-center hover-primary transition-all text-decoration-none"
                  onClick={onClose}
                  title="Hide Analytics"
                  aria-label="Close"
                >
                  <IconifyIcon icon="solar:close-circle-broken" className="fs-20" />
                </button>
              )}
            </div>
          </CardHeader>

          {/* Tab 1: Overview (Status Doughnut + 8 Interactive Filter Cards) */}
          {activeTab === 'overview' && (
            <CardBody className="p-3">
              <Row className="g-3 align-items-stretch">
                {/* Status Distribution Doughnut Chart */}
                <Col xs={12} lg={5} xl={4}>
                  <Card className="border border-light-subtle bg-body-tertiary h-100 mb-0 shadow-none">
                    <CardHeader className="bg-transparent border-bottom py-2 d-flex align-items-center justify-content-between">
                      <span className="fw-semibold text-body-emphasis fs-13 d-flex align-items-center gap-1.5">
                        <IconifyIcon icon="solar:chart-pie-broken" className="text-primary fs-16" />
                        Status Distribution
                      </span>
                      <Badge bg="primary-subtle" className="text-primary border border-primary-subtle fs-11">
                        {presentRate}% Present
                      </Badge>
                    </CardHeader>
                    <CardBody className="p-2.5 d-flex flex-column justify-content-between" style={{ minHeight: '300px' }}>
                      <div className="position-relative d-flex align-items-center justify-content-center" style={{ height: '220px' }}>
                        <SafeChart chartConfig={getStatusDistributionChartConfig()} type="doughnut" height={220} />
                        <div className="position-absolute text-center pointer-events-none" style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 10 }}>
                          <span className="text-muted d-block uppercase fw-semibold tracking-wider" style={{ fontSize: '10px' }}>Present Rate</span>
                          <span className="fw-bold text-body-emphasis" style={{ fontSize: '24px', lineHeight: '1.2' }}>{presentRate}%</span>
                        </div>
                      </div>

                      <div className="mt-2 pt-2 border-top border-light-subtle">
                        <div className="d-flex flex-wrap align-items-center justify-content-center gap-2">
                          {legendItems.map((item, idx) => (
                            <div key={idx} className="d-flex align-items-center" style={{ fontSize: '11px' }}>
                              <span className="rounded-circle d-inline-block me-1" style={{ width: '6px', height: '6px', backgroundColor: item.color }}></span>
                              <span className="text-muted me-1">{item.label}</span>
                              <span className="fw-bold text-body-emphasis me-1">{item.count}</span>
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
                  <Row className="g-2.5 row-cols-2 row-cols-sm-4 h-100 align-content-start">
                    {/* Total Records */}
                    <Col>
                      <Card
                        className={`card-stat-records card-stat-widget stat-card-clickable h-100 mb-0 ${
                          isCardSelected('total') ? 'card-stat-active-records' : 'shadow-none'
                        }`}
                        onClick={() => handleCardClick('total')}
                        title="Click to view all records"
                      >
                        <CardBody className="p-2.5 d-flex flex-column justify-content-between h-100">
                          <div className="d-flex align-items-center justify-content-between mb-2">
                            <span className="text-muted fw-semibold fs-12 text-truncate">Total Records</span>
                            <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '30px', height: '30px', transition: 'all 0.3s ease' }}>
                              <IconifyIcon icon="solar:users-group-rounded-broken" className="fs-17" />
                            </div>
                          </div>
                          <div className="d-flex align-items-baseline justify-content-between mt-1">
                            <h4 className="fw-bold mb-0 text-body-emphasis">
                              {loading ? <Spinner animation="border" size="sm" /> : totalRecords}
                            </h4>
                            {isCardSelected('total') && (
                              <span className="badge bg-primary-subtle text-primary border border-primary-subtle fs-10 px-1 py-0 rounded">
                                All
                              </span>
                            )}
                          </div>
                        </CardBody>
                      </Card>
                    </Col>

                    {/* Present */}
                    <Col>
                      <Card
                        className={`card-stat-present card-stat-widget stat-card-clickable h-100 mb-0 ${
                          isCardSelected('present') ? 'card-stat-active-present' : 'shadow-none'
                        }`}
                        onClick={() => handleCardClick('present')}
                        title="Click to filter by Present"
                      >
                        <CardBody className="p-2.5 d-flex flex-column justify-content-between h-100">
                          <div className="d-flex align-items-center justify-content-between mb-2">
                            <span className="text-muted fw-semibold fs-12 text-truncate">Present</span>
                            <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '30px', height: '30px', transition: 'all 0.3s ease' }}>
                              <IconifyIcon icon="solar:check-circle-broken" className="fs-17" />
                            </div>
                          </div>
                          <div className="d-flex align-items-baseline justify-content-between mt-1">
                            <h4 className="fw-bold mb-0 text-body-emphasis">
                              {loading ? <Spinner animation="border" size="sm" /> : presentCount}
                            </h4>
                            {isCardSelected('present') && (
                              <span className="badge bg-success-subtle text-success border border-success-subtle fs-10 px-1 py-0 rounded">
                                Filtered
                              </span>
                            )}
                          </div>
                        </CardBody>
                      </Card>
                    </Col>

                    {/* Late */}
                    <Col>
                      <Card
                        className={`card-stat-late card-stat-widget stat-card-clickable h-100 mb-0 ${
                          isCardSelected('late') ? 'card-stat-active-late' : 'shadow-none'
                        }`}
                        onClick={() => handleCardClick('late')}
                        title="Click to filter by Late"
                      >
                        <CardBody className="p-2.5 d-flex flex-column justify-content-between h-100">
                          <div className="d-flex align-items-center justify-content-between mb-2">
                            <span className="text-muted fw-semibold fs-12 text-truncate">Late</span>
                            <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '30px', height: '30px', transition: 'all 0.3s ease' }}>
                              <IconifyIcon icon="solar:clock-circle-broken" className="fs-17" />
                            </div>
                          </div>
                          <div className="d-flex align-items-baseline justify-content-between mt-1">
                            <h4 className="fw-bold mb-0 text-body-emphasis">
                              {loading ? <Spinner animation="border" size="sm" /> : lateCount}
                            </h4>
                            {isCardSelected('late') && (
                              <span className="badge bg-warning-subtle text-warning border border-warning-subtle fs-10 px-1 py-0 rounded">
                                Filtered
                              </span>
                            )}
                          </div>
                        </CardBody>
                      </Card>
                    </Col>

                    {/* Half Day */}
                    <Col>
                      <Card
                        className={`card-stat-halfday card-stat-widget stat-card-clickable h-100 mb-0 ${
                          isCardSelected('halfday') ? 'card-stat-active-halfday' : 'shadow-none'
                        }`}
                        onClick={() => handleCardClick('halfday')}
                        title="Click to filter by Half Day"
                      >
                        <CardBody className="p-2.5 d-flex flex-column justify-content-between h-100">
                          <div className="d-flex align-items-center justify-content-between mb-2">
                            <span className="text-muted fw-semibold fs-12 text-truncate">Half Day</span>
                            <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '30px', height: '30px', transition: 'all 0.3s ease' }}>
                              <IconifyIcon icon="solar:clock-circle-broken" className="fs-17" />
                            </div>
                          </div>
                          <div className="d-flex align-items-baseline justify-content-between mt-1">
                            <h4 className="fw-bold mb-0 text-body-emphasis">
                              {loading ? <Spinner animation="border" size="sm" /> : halfDayCount}
                            </h4>
                            {isCardSelected('halfday') && (
                              <span className="badge bg-info-subtle text-info border border-info-subtle fs-10 px-1 py-0 rounded">
                                Filtered
                              </span>
                            )}
                          </div>
                        </CardBody>
                      </Card>
                    </Col>

                    {/* On Leave */}
                    <Col>
                      <Card
                        className={`card-stat-onleave card-stat-widget stat-card-clickable h-100 mb-0 ${
                          isCardSelected('onleave') ? 'card-stat-active-onleave' : 'shadow-none'
                        }`}
                        onClick={() => handleCardClick('onleave')}
                        title="Click to filter by On Leave"
                      >
                        <CardBody className="p-2.5 d-flex flex-column justify-content-between h-100">
                          <div className="d-flex align-items-center justify-content-between mb-2">
                            <span className="text-muted fw-semibold fs-12 text-truncate">On Leave</span>
                            <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '30px', height: '30px', transition: 'all 0.3s ease' }}>
                              <IconifyIcon icon="solar:calendar-broken" className="fs-17" />
                            </div>
                          </div>
                          <div className="d-flex align-items-baseline justify-content-between mt-1">
                            <h4 className="fw-bold mb-0 text-body-emphasis">
                              {loading ? <Spinner animation="border" size="sm" /> : onLeaveCount}
                            </h4>
                            {isCardSelected('onleave') && (
                              <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle fs-10 px-1 py-0 rounded">
                                Filtered
                              </span>
                            )}
                          </div>
                        </CardBody>
                      </Card>
                    </Col>

                    {/* Holiday */}
                    <Col>
                      <Card
                        className={`card-stat-holiday card-stat-widget stat-card-clickable h-100 mb-0 ${
                          isCardSelected('holiday') ? 'card-stat-active-holiday' : 'shadow-none'
                        }`}
                        onClick={() => handleCardClick('holiday')}
                        title="Click to filter by Holiday"
                      >
                        <CardBody className="p-2.5 d-flex flex-column justify-content-between h-100">
                          <div className="d-flex align-items-center justify-content-between mb-2">
                            <span className="text-muted fw-semibold fs-12 text-truncate">Holiday</span>
                            <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '30px', height: '30px', transition: 'all 0.3s ease' }}>
                              <IconifyIcon icon="solar:sun-fog-broken" className="fs-17" />
                            </div>
                          </div>
                          <div className="d-flex align-items-baseline justify-content-between mt-1">
                            <h4 className="fw-bold mb-0 text-body-emphasis">
                              {loading ? <Spinner animation="border" size="sm" /> : holidayCount}
                            </h4>
                            {isCardSelected('holiday') && (
                              <span className="badge bg-primary-subtle text-primary border border-primary-subtle fs-10 px-1 py-0 rounded">
                                Filtered
                              </span>
                            )}
                          </div>
                        </CardBody>
                      </Card>
                    </Col>

                    {/* Exchanged Leave */}
                    <Col>
                      <Card
                        className={`card-stat-exchanged card-stat-widget stat-card-clickable h-100 mb-0 ${
                          isCardSelected('exchanged') ? 'card-stat-active-exchanged' : 'shadow-none'
                        }`}
                        onClick={() => handleCardClick('exchanged')}
                        title="Click to filter by Exchanged Leave"
                      >
                        <CardBody className="p-2.5 d-flex flex-column justify-content-between h-100">
                          <div className="d-flex align-items-center justify-content-between mb-2">
                            <span className="text-muted fw-semibold fs-12 text-truncate">Exchanged</span>
                            <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '30px', height: '30px', transition: 'all 0.3s ease' }}>
                              <IconifyIcon icon="solar:refresh-broken" className="fs-17" />
                            </div>
                          </div>
                          <div className="d-flex align-items-baseline justify-content-between mt-1">
                            <h4 className="fw-bold mb-0 text-body-emphasis">
                              {loading ? <Spinner animation="border" size="sm" /> : exchangedLeaveCount}
                            </h4>
                            {isCardSelected('exchanged') && (
                              <span className="badge bg-dark-subtle text-dark border border-dark-subtle fs-10 px-1 py-0 rounded">
                                Filtered
                              </span>
                            )}
                          </div>
                        </CardBody>
                      </Card>
                    </Col>

                    {/* Absent */}
                    <Col>
                      <Card
                        className={`card-stat-absent card-stat-widget stat-card-clickable h-100 mb-0 ${
                          isCardSelected('absent') ? 'card-stat-active-absent' : 'shadow-none'
                        }`}
                        onClick={() => handleCardClick('absent')}
                        title="Click to filter by Absent"
                      >
                        <CardBody className="p-2.5 d-flex flex-column justify-content-between h-100">
                          <div className="d-flex align-items-center justify-content-between mb-2">
                            <span className="text-muted fw-semibold fs-12 text-truncate">Absent</span>
                            <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '30px', height: '30px', transition: 'all 0.3s ease' }}>
                              <IconifyIcon icon="solar:close-circle-broken" className="fs-17" />
                            </div>
                          </div>
                          <div className="d-flex align-items-baseline justify-content-between mt-1">
                            <h4 className="fw-bold mb-0 text-body-emphasis">
                              {loading ? <Spinner animation="border" size="sm" /> : absentCount}
                            </h4>
                            {isCardSelected('absent') && (
                              <span className="badge bg-danger-subtle text-danger border border-danger-subtle fs-10 px-1 py-0 rounded">
                                Filtered
                              </span>
                            )}
                          </div>
                        </CardBody>
                      </Card>
                    </Col>
                  </Row>
                </Col>
              </Row>
            </CardBody>
          )}

          {/* Tab 2: By Department Breakdown */}
          {activeTab === 'department' && hasDepartmentData && (
            <CardBody className="p-3">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="fw-semibold text-body-emphasis fs-13 d-flex align-items-center gap-1.5">
                  <IconifyIcon icon="solar:buildings-broken" className="text-primary fs-16" />
                  Department Breakdown
                </span>
                <span className="text-muted fs-11">Present &amp; Absent Distribution by Department</span>
              </div>
              <div style={{ minHeight: '260px', height: '280px' }}>
                <SafeChart chartConfig={getDepartmentChartConfig()} type="bar" height={280} />
              </div>
            </CardBody>
          )}

          {/* Tab 3: By Location Breakdown */}
          {activeTab === 'location' && hasLocationData && (
            <CardBody className="p-3">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="fw-semibold text-body-emphasis fs-13 d-flex align-items-center gap-1.5">
                  <IconifyIcon icon="solar:map-point-broken" className="text-primary fs-16" />
                  Location Breakdown
                </span>
                <span className="text-muted fs-11">Present &amp; Absent Distribution by Location</span>
              </div>
              <div style={{ minHeight: '260px', height: '280px' }}>
                <SafeChart chartConfig={getLocationChartConfig()} type="bar" height={280} />
              </div>
            </CardBody>
          )}
        </Card>
      </div>
    </Collapse>
  )
}

export default AttendanceStatistics
