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
          .card-stat-records {
              background-color: rgba(93, 109, 126, 0.08) !important;
              border: 1px solid rgba(93, 109, 126, 0.15) !important;
          }
          .card-stat-records .avatar-sm {
              background-color: #5d6d7e !important;
          }
          .card-stat-active-records {
              border: 2px solid #5d6d7e !important;
              box-shadow: 0 0 12px rgba(93, 109, 126, 0.4) !important;
          }

          .card-stat-present {
              background-color: rgba(121, 185, 125, 0.08) !important;
              border: 1px solid rgba(121, 185, 125, 0.15) !important;
          }
          .card-stat-present .avatar-sm {
              background-color: #79b97d !important;
          }
          .card-stat-active-present {
              border: 2px solid #79b97d !important;
              box-shadow: 0 0 12px rgba(121, 185, 125, 0.4) !important;
          }

          .card-stat-late {
              background-color: rgba(222, 151, 63, 0.08) !important;
              border: 1px solid rgba(222, 151, 63, 0.15) !important;
          }
          .card-stat-late .avatar-sm {
              background-color: #de973f !important;
          }
          .card-stat-active-late {
              border: 2px solid #de973f !important;
              box-shadow: 0 0 12px rgba(222, 151, 63, 0.4) !important;
          }

          .card-stat-halfday {
              background-color: rgba(97, 181, 201, 0.08) !important;
              border: 1px solid rgba(97, 181, 201, 0.15) !important;
          }
          .card-stat-halfday .avatar-sm {
              background-color: #61b5c9 !important;
          }
          .card-stat-active-halfday {
              border: 2px solid #61b5c9 !important;
              box-shadow: 0 0 12px rgba(97, 181, 201, 0.4) !important;
          }

          .card-stat-onleave {
              background-color: rgba(166, 166, 166, 0.08) !important;
              border: 1px solid rgba(166, 166, 166, 0.15) !important;
          }
          .card-stat-onleave .avatar-sm {
              background-color: #a6a6a6 !important;
          }
          .card-stat-active-onleave {
              border: 2px solid #a6a6a6 !important;
              box-shadow: 0 0 12px rgba(166, 166, 166, 0.4) !important;
          }

          .card-stat-holiday {
              background-color: rgba(243, 156, 18, 0.08) !important;
              border: 1px solid rgba(243, 156, 18, 0.15) !important;
          }
          .card-stat-holiday .avatar-sm {
              background-color: #f39c12 !important;
          }
          .card-stat-active-holiday {
              border: 2px solid #f39c12 !important;
              box-shadow: 0 0 12px rgba(243, 156, 18, 0.4) !important;
          }

          .card-stat-exchanged {
              background-color: rgba(74, 83, 88, 0.08) !important;
              border: 1px solid rgba(74, 83, 88, 0.15) !important;
          }
          .card-stat-exchanged .avatar-sm {
              background-color: #4a5358 !important;
          }
          .card-stat-active-exchanged {
              border: 2px solid #4a5358 !important;
              box-shadow: 0 0 12px rgba(74, 83, 88, 0.4) !important;
          }

          .card-stat-absent {
              background-color: rgba(214, 111, 106, 0.08) !important;
              border: 1px solid rgba(214, 111, 106, 0.15) !important;
          }
          .card-stat-absent .avatar-sm {
              background-color: #d66f6a !important;
          }
          .card-stat-active-absent {
              border: 2px solid #d66f6a !important;
              box-shadow: 0 0 12px rgba(214, 111, 106, 0.4) !important;
          }

          .stat-card-clickable {
              cursor: pointer;
              transition: all 0.2s ease-in-out;
              user-select: none;
          }
          .stat-card-clickable:hover {
              transform: translateY(-3px);
              box-shadow: 0 6px 15px rgba(0, 0, 0, 0.1) !important;
          }
        `}</style>


        {/* Statistics Grid */}
        <Row className="row-cols-1 row-cols-sm-2 row-cols-md-4 row-cols-xl-8 g-3 mb-3">
          {/* Total Records */}
          <Col>
            <Card
              className={`card-stat-records stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('total') ? 'card-stat-active-records' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('total')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:users-group-rounded-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">{loading ? <Spinner animation="border" size="sm" /> : totalRecords}</h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Total Records</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Present */}
          <Col>
            <Card
              className={`card-stat-present stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('present') ? 'card-stat-active-present' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('present')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:check-circle-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : presentCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Present</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Late */}
          <Col>
            <Card
              className={`card-stat-late stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('late') ? 'card-stat-active-late' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('late')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:clock-circle-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : lateCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Late</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Half Day */}
          <Col>
            <Card
              className={`card-stat-halfday stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('halfday') ? 'card-stat-active-halfday' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('halfday')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:clock-circle-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : halfDayCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Half Day</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* On Leave */}
          <Col>
            <Card
              className={`card-stat-onleave stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('onleave') ? 'card-stat-active-onleave' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('onleave')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:calendar-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : onLeaveCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">On Leave</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Holiday */}
          <Col>
            <Card
              className={`card-stat-holiday stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('holiday') ? 'card-stat-active-holiday' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('holiday')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:sun-fog-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : holidayCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Holiday</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Exchanged Leave */}
          <Col>
            <Card
              className={`card-stat-exchanged stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('exchanged') ? 'card-stat-active-exchanged' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('exchanged')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:refresh-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : exchangedLeaveCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Exchanged</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Absent */}
          <Col>
            <Card
              className={`card-stat-absent stat-card-clickable h-100 mb-0 border-0 ${
                isCardSelected('absent') ? 'card-stat-active-absent' : 'shadow-sm'
              }`}
              onClick={() => handleCardClick('absent')}
            >
              <CardBody className="p-3">
                <div className="d-flex align-items-center">
                  <div className="avatar-sm rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0" style={{ width: '36px', height: '36px' }}>
                    <IconifyIcon icon="solar:close-circle-broken" className="text-white fs-18" />
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="mb-0 text-truncate fw-bold">
                      {loading ? <Spinner animation="border" size="sm" /> : absentCount}
                    </h4>
                    <p className="text-muted mb-0 text-truncate fs-12">Absent</p>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>
        </Row>

        {/* Charts Row 1: Status Distribution & Location Breakdown */}
        <Row className="g-3 mt-2">
          {/* Status Distribution Doughnut Chart */}
          <Col xs={12} lg={hasLocationData ? 4 : 12} className={!hasLocationData ? "d-flex justify-content-center" : ""}>
            <Card className="shadow-sm border border-light h-100 mb-0 w-100" style={!hasLocationData ? { maxWidth: '500px' } : {}}>
              <CardHeader className="bg-white border-bottom border-light py-2 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:chart-pie-broken" className="text-primary fs-18" />
                <h6 className="mb-0 fw-semibold text-dark fs-14">Status Distribution</h6>
              </CardHeader>
              <CardBody className="p-3 d-flex flex-column justify-content-between" style={{ minHeight: '380px' }}>
                <div className="position-relative d-flex align-items-center justify-content-center" style={{ height: '240px' }}>
                  <SafeChart chartConfig={getStatusDistributionChartConfig()} type="doughnut" height={240} />
                  <div className="position-absolute text-center pointer-events-none" style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 10 }}>
                    <span className="text-muted d-block uppercase fw-semibold tracking-wider" style={{ fontSize: '10px' }}>Present Rate</span>
                    <span className="fw-bold text-dark" style={{ fontSize: '24px', lineHeight: '1.2' }}>{presentRate}%</span>
                  </div>
                </div>

                <div className="mt-2 pt-2 border-top border-light">
                  <div className="d-flex flex-wrap align-items-center justify-content-center gap-x-3 gap-y-2">
                    {legendItems.map((item, idx) => (
                      <div key={idx} className="d-flex align-items-center gap-1.5" style={{ fontSize: '12px' }}>
                        <span className="rounded-circle d-inline-block" style={{ width: '8px', height: '8px', backgroundColor: item.color }}></span>
                        <span className="text-muted">{item.label}:</span>
                        <span className="fw-semibold text-dark">{item.count}</span>
                        <small className="text-muted">({totalRecords > 0 ? ((item.count / totalRecords) * 100).toFixed(0) : 0}%)</small>
                      </div>
                    ))}
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>

          {/* Location Breakdown Bar Chart */}
          {hasLocationData && (
            <Col xs={12} lg={8}>
              <Card className="shadow-sm border border-light h-100 mb-0">
                <CardHeader className="bg-white border-bottom border-light py-2 d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:map-point-broken" className="text-primary fs-18" />
                  <h6 className="mb-0 fw-semibold text-dark fs-14">Location Breakdown</h6>
                </CardHeader>
                <CardBody className="p-3" style={{ minHeight: '380px' }}>
                  <SafeChart chartConfig={getLocationChartConfig()} type="bar" height={320} />
                </CardBody>
              </Card>
            </Col>
          )}
        </Row>

        {/* Charts Row 2: Department Breakdown (Full Width) */}
        <Row className="g-3 mt-3">
          <Col xs={12}>
            <Card className="shadow-sm border border-light mb-0">
              <CardHeader className="bg-white border-bottom border-light py-2 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:users-group-two-rounded-broken" className="text-primary fs-18" />
                <h6 className="mb-0 fw-semibold text-dark fs-14">Department Breakdown</h6>
              </CardHeader>
              <CardBody className="p-3 d-flex flex-column justify-content-center" style={{ minHeight: '380px' }}>
                {hasDepartmentData ? (
                  <SafeChart chartConfig={getDepartmentChartConfig()} type="bar" height={320} />
                ) : (
                  <div className="d-flex align-items-center justify-content-center h-100 flex-column text-muted py-5">
                    <IconifyIcon icon="solar:info-circle-broken" className="fs-32 text-muted mb-2" />
                    <span className="fs-13">No department analytics data available</span>
                  </div>
                )}
              </CardBody>
            </Card>
          </Col>
        </Row>
      </div>
    </Collapse>
  )
}

export default AttendanceStatistics
